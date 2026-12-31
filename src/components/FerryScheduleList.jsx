import ReservationLink from './ReservationLink';

function FerryScheduleList({ activeRoute, formatHora, formatearRestante, horarios, minutosHasta, proximasSalidas, tabDia }) {
    if (horarios.length === 0) return null;

    const hayEnlace = horarios.some(h => h.enlaceReserva);

    return (
        <div className="transporte-horarios-full">
            <h3 className="transporte-horarios-title">Todos los horarios — {activeRoute}</h3>
            <div className="bus-table-wrapper">
                <table className="bus-schedule-table">
                    <thead>
                        <tr>
                            <th>Salida</th>
                            <th>Naviera</th>
                            <th>Estado</th>
                            {hayEnlace && <th>Boleto</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {horarios.map((horario, index) => {
                            const minutos = minutosHasta(horario.horaSalida);
                            const pasado = tabDia === 'hoy' && minutos < 0;
                            const esProximo = !pasado && proximasSalidas[0] === horario;
                            return (
                                <tr
                                    key={horario.id || index}
                                    className={`${pasado ? 'is-past' : ''} ${esProximo ? 'is-next' : ''}`}
                                >
                                    <td className="bus-td-time">
                                        <span>{formatHora(horario.horaSalida)}</span>
                                        {esProximo && <span className="badge-orange bus-table-badge">Próximo</span>}
                                    </td>
                                    <td>
                                        <span className="bus-td-service">{horario.embarcacionNombre || 'Naviera Tambor'}</span>
                                        <span className="bus-td-operator">
                                            {horario.terminalNombre || horario.origen}
                                            {horario.esNocturno ? ' · Nocturno' : ''}
                                        </span>
                                    </td>
                                    <td className="bus-td-status">
                                        {pasado ? (
                                            <span className="transporte-row-salido">Salió</span>
                                        ) : tabDia === 'manana' ? (
                                            <span className="transporte-row-restante">Mañana</span>
                                        ) : (
                                            <span className="transporte-row-restante">{formatearRestante(minutos)}</span>
                                        )}
                                    </td>
                                    {hayEnlace && (
                                        <td>
                                            {!pasado && horario.enlaceReserva ? (
                                                <ReservationLink
                                                    className="transporte-row-link"
                                                    href={horario.enlaceReserva}
                                                    label="Reservar"
                                                />
                                            ) : (
                                                <span className="bus-td-muted">—</span>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default FerryScheduleList;
