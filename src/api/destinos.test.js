import test from 'node:test';
import assert from 'node:assert/strict';
import { destinoMision } from './destinos.js';

const grupos = {
    '/perfil': ['perfil_ver','perfil_avatar'],
    '/': ['lugar_ver_detalle','favorito_agregar','lugar_buscar','mapa_filtro_categoria',
        'favoritos_filtrar','mapa_recentrar','checkin','qr_escanear'],
    '/buses': ['bus_consultar','bus_ver_mapa'],
    '/ferry': ['ferry_ver_horarios'],
    '/noticias': ['noticia_abrir','noticias_buscar','noticias_filtro_categoria'],
    '/comunidad?publicar=1': ['foto_subir'],
};
for (const [ruta, eventos] of Object.entries(grupos)) {
    test('Guía de misiones para ' + ruta, () => {
        for (const evento of eventos) {
            const destino = destinoMision({ evento });
            assert.equal(destino.ruta, ruta);
            assert.ok(destino.ayuda && destino.boton);
        }
    });
}
test('Una acción desconocida no abre otro destino', () => {
    for (const evento of [undefined, 'constructor', 'otra']) assert.equal(destinoMision({ evento }), null);
});

test('Las cinco misiones originales sin evento también tienen un destino', () => {
    const acciones = ['checkin','lugar_ver_detalle','lugar_resena','perfil_completar','lugar_compartir'];
    acciones.forEach((evento, i) => assert.equal(destinoMision({ id: i+1 }).evento, evento));
    assert.equal(destinoMision({ id: 1, codigo: 'D-99' }), null);
});
