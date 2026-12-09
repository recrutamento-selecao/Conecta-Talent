function escaparTexto(valor = "") {
    return String(valor)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

export function abrirModalConfirmacaoCandidatura(vaga = {}, onConfirmar) {
    document.getElementById("modal-confirmar-candidatura-backdrop")?.remove();

    const titulo = escaparTexto(vaga.titulo || vaga.titulo_vaga || "esta vaga");
    const empresa = vaga.empresa ? ` — ${escaparTexto(vaga.empresa)}` : "";
    const detalhes = [
        vaga.localizacao || vaga.local,
        vaga.modelo || vaga.modalidade,
        vaga.contrato || vaga.tipo_contrato
    ]
        .filter(Boolean)
        .map(escaparTexto)
        .join(" • ");

    const backdrop = document.createElement("div");
    backdrop.id = "modal-confirmar-candidatura-backdrop";
    backdrop.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        padding: 16px;
    `;

    backdrop.innerHTML = `
        <div role="dialog" aria-modal="true" aria-labelledby="titulo-modal-candidatura" style="
            background: #ffffff;
            color: #0f172a;
            width: 100%;
            max-width: 420px;
            border-radius: 12px;
            padding: 24px;
            box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.15);
            font-family: inherit;
        ">
            <h3 id="titulo-modal-candidatura" style="margin: 0 0 8px; font-size: 18px; font-weight: 700;">
                Tem certeza que deseja se candidatar a esta vaga?
            </h3>
            <p style="margin: 0 0 6px; font-size: 14px; font-weight: 600; color: #1e293b;">
                ${titulo}${empresa}
            </p>
            ${
                detalhes
                    ? `<p style="margin: 0 0 18px; font-size: 13px; color: #64748b;">${detalhes}</p>`
                    : `<div style="margin-bottom: 18px;"></div>`
            }
            <div style="display: flex; justify-content: flex-end; gap: 10px;">
                <button type="button" id="btn-cancelar-candidatura" style="
                    padding: 9px 16px;
                    border-radius: 8px;
                    border: 1px solid #cbd5e1;
                    background: #ffffff;
                    color: #334155;
                    font-size: 14px;
                    font-weight: 500;
                    cursor: pointer;
                ">Cancelar</button>
                <button type="button" id="btn-confirmar-candidatura" style="
                    padding: 9px 18px;
                    border-radius: 8px;
                    border: none;
                    background: #1d4ed8;
                    color: #ffffff;
                    font-size: 14px;
                    font-weight: 600;
                    cursor: pointer;
                ">Confirmar candidatura</button>
            </div>
        </div>
    `;

    const fechar = () => {
        document.removeEventListener("keydown", aoPressionarEsc);
        backdrop.remove();
    };

    const aoPressionarEsc = (ev) => {
        if (ev.key === "Escape") fechar();
    };

    backdrop.addEventListener("click", (ev) => {
        if (ev.target === backdrop) fechar();
    });

    backdrop.querySelector("#btn-cancelar-candidatura").addEventListener("click", fechar);
    backdrop.querySelector("#btn-confirmar-candidatura").addEventListener("click", () => {
        fechar();
        if (typeof onConfirmar === "function") {
            onConfirmar(vaga);
        }
    });

    document.addEventListener("keydown", aoPressionarEsc);
    document.body.appendChild(backdrop);
    backdrop.querySelector("#btn-confirmar-candidatura").focus();
}