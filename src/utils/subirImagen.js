import { supabase } from '../lib/supabase';

const MAX_BYTES = 5 * 1024 * 1024;

async function comprimirImagen(file, maxDim = 960, quality = 0.82) {
    if (!file || typeof document === 'undefined' || typeof Image === 'undefined') return file;
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onerror = () => resolve(file);
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => resolve(file);
            img.onload = () => {
                let { width, height } = img;
                if (width > maxDim || height > maxDim) {
                    if (width >= height) {
                        height = Math.round((height * maxDim) / width);
                        width = maxDim;
                    } else {
                        width = Math.round((width * maxDim) / height);
                        height = maxDim;
                    }
                }
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) return resolve(file);
                ctx.drawImage(img, 0, 0, width, height);
                canvas.toBlob(
                    (blob) => {
                        if (!blob) return resolve(file);
                        resolve(new File([blob], 'foto.jpg', { type: 'image/jpeg' }));
                    },
                    'image/jpeg',
                    quality
                );
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

export async function subirImagenStorage(file, { bucket = 'avatars', folder = 'uploads', maxDim = 960 } = {}) {
    if (!file) throw new Error('Seleccioná una imagen.');
    if (!file.type?.startsWith('image/')) throw new Error('El archivo debe ser una imagen.');
    if (file.size > MAX_BYTES) throw new Error('La imagen no puede superar 5 MB.');
    if (!supabase?.storage) {
        throw new Error('Almacenamiento no configurado en este entorno.');
    }

    const optimizada = await comprimirImagen(file, maxDim);
    const ext = optimizada.type === 'image/jpeg' ? 'jpg' : (file.name.split('.').pop() || 'jpg').toLowerCase();
    const ruta = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(ruta, optimizada, {
            cacheControl: '3600',
            contentType: optimizada.type || 'image/jpeg',
            upsert: false,
        });

    if (uploadError) {
        throw new Error(
            uploadError.message?.includes('not found') || uploadError.message?.includes('Bucket')
                ? `Creá el bucket "${bucket}" en Supabase Storage para subir fotos.`
                : 'No se pudo subir la imagen. Verificá tu sesión y permisos.'
        );
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(ruta);
    if (!data?.publicUrl) {
        throw new Error('No se pudo obtener la URL pública de la imagen.');
    }
    return data.publicUrl;
}
