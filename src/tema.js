export function leerTema() {
    return localStorage.getItem('meaple:tema') === 'claro' ? 'claro' : 'oscuro';
}

export function aplicarTema(tema) {
    document.documentElement.dataset.tema = tema;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema === 'claro' ? '#fffaf6' : '#19191d');
}
