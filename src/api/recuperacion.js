import axios from 'axios';

// Las escrituras nunca se repiten por un corte de red.
export function instalarRecuperacion(cliente) {
    cliente.interceptors.request.use(config => {
        if (config.method === 'get' && config.timeout === 60000) config.timeout = 10000;
        return config;
    });
    cliente.interceptors.response.use(undefined, async error => {
        const config = error.config;
        const transitorio = ['ERR_NETWORK', 'ECONNABORTED', 'ETIMEDOUT'].includes(error.code)
            || [502, 503, 504].includes(error.response?.status);
        if (!transitorio || config?.method !== 'get' || config._reintentoRed || config.signal?.aborted) {
            throw error;
        }
        config._reintentoRed = true;
        await new Promise(resolve => setTimeout(resolve, 750));
        if (config.signal?.aborted) throw new axios.CanceledError();
        return cliente.request(config);
    });
}
