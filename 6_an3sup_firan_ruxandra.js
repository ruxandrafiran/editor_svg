const NS_SVG = "http://www.w3.org/2000/svg";

const canvas = document.getElementById("canvas");
const butoaneUnelte = document.querySelectorAll("button[data-tool]");
const inputCuloareContur = document.getElementById("culoareContur");
const inputGrosimeContur = document.getElementById("grosimeContur");
const inputCuloareUmplere = document.getElementById("culoareUmplere");
const butonUndo = document.getElementById("btnUndo");
const butonSterge = document.getElementById("btnSterge");
const butonExportPng = document.getElementById("btnExportPng");
const butonSalveazaSvg = document.getElementById("btnSalveazaSvg");
const butonImportSvg = document.getElementById("btnImportSvg");
const fileImportSvg = document.getElementById("fileImportSvg");
const spanCoordX = document.getElementById("coordX");
const spanCoordY = document.getElementById("coordY");
const statusSalvare = document.getElementById("statusSalvare");

let unealtaCurenta = "selectie";
let desenare = false;
let startX = 0;
let startY = 0;
let elementDesenare = null;

let elementSelectat = null;
let mutareElement = false;
let pozitieMouseStart = null;

let stivaUndo = [];
const UNDO_MAX = 20;

let grupPuncteEditare = null;
let polilinieEditata = null;
let punctAncorareMutat = null;
let indexPunctMutat = -1;

const CHEIE_STOCARE = "editor_svg_firan_ruxandra";

function pozitieMouse(e) {
    const p = canvas.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    const rezultat = p.matrixTransform(canvas.getScreenCTM().inverse());
    return { x: rezultat.x, y: rezultat.y };
}

function actualizareCoordonate(pos) {
    spanCoordX.textContent = pos.x.toFixed(0);
    spanCoordY.textContent = pos.y.toFixed(0);
}

function adaugareStareUndo() {
    const stare = canvas.innerHTML;
    stivaUndo.push(stare);
    if (stivaUndo.length > UNDO_MAX) {
        stivaUndo.shift();
    }
}

function actiuneUndo() {
    if (stivaUndo.length === 0) return;
    const stareVeche = stivaUndo.pop();
    canvas.innerHTML = stareVeche;
    stergereSelectie();
    stergerePuncteEditare();
}

function actualizareButoaneUnelte() {
    butoaneUnelte.forEach(b => {
        if (b.dataset.tool === unealtaCurenta) {
            b.classList.add("active");
        } else {
            b.classList.remove("active");
        }
    });
    if (unealtaCurenta === "selectie") {
        canvas.classList.add("select-mode");
    } else {
        canvas.classList.remove("select-mode");
    }
}

function stergereSelectie() {
    if (elementSelectat) {
        elementSelectat.classList.remove("element-selectat");
    }
    elementSelectat = null;
}

function salvareLocalStorage() {
    const continut = canvas.innerHTML;
    localStorage.setItem(CHEIE_STOCARE, continut);
    statusSalvare.textContent = "Desen salvat automat";
}

function incarcareLocalStorage() {
    const salvat = localStorage.getItem(CHEIE_STOCARE);
    if (salvat) {
        canvas.innerHTML = salvat;
        statusSalvare.textContent = "Desen incarcat din localStorage";
    }
}

function stergerePuncteEditare() {
    if (grupPuncteEditare) {
        canvas.removeChild(grupPuncteEditare);
        grupPuncteEditare = null;
        polilinieEditata = null;
        punctAncorareMutat = null;
        indexPunctMutat = -1;
    }
}

butoaneUnelte.forEach(buton => {
    buton.addEventListener("click", () => {
        unealtaCurenta = buton.dataset.tool;
        actualizareButoaneUnelte();
        stergereSelectie();
        stergerePuncteEditare();
    });
});

butonUndo.addEventListener("click", () => {
    actiuneUndo();
    salvareLocalStorage();
});

butonSterge.addEventListener("click", () => {
    if (elementSelectat) {
        adaugareStareUndo();
        canvas.removeChild(elementSelectat);
        stergereSelectie();
        stergerePuncteEditare();
        salvareLocalStorage();
    }
});

butonExportPng.addEventListener("click", () => {
    exportPng();
});

butonSalveazaSvg.addEventListener("click", () => {
    salvaresvg();
});

butonImportSvg.addEventListener("click", () => {
    fileImportSvg.click();
});

fileImportSvg.addEventListener("change", () => {
    const fisier = fileImportSvg.files[0];
    if (!fisier) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        canvas.innerHTML = e.target.result;
        stergereSelectie();
        stergerePuncteEditare();
        salvareLocalStorage();
    };
    reader.readAsText(fisier);
});

function creareForma(x, y) {
    let elem = null;
    if (unealtaCurenta === "linie") {
        elem = document.createElementNS(NS_SVG, "line");
        elem.setAttribute("x1", x);
        elem.setAttribute("y1", y);
        elem.setAttribute("x2", x);
        elem.setAttribute("y2", y);
    } else if (unealtaCurenta === "dreptunghi") {
        elem = document.createElementNS(NS_SVG, "rect");
        elem.setAttribute("x", x);
        elem.setAttribute("y", y);
        elem.setAttribute("width", 0);
        elem.setAttribute("height", 0);
    } else if (unealtaCurenta === "oval") {
        elem = document.createElementNS(NS_SVG, "ellipse");
        elem.setAttribute("cx", x);
        elem.setAttribute("cy", y);
        elem.setAttribute("rx", 0);
        elem.setAttribute("ry", 0);
    } else if (unealtaCurenta === "desen") {
        elem = document.createElementNS(NS_SVG, "polyline");
        elem.setAttribute("points", x + "," + y);
        elem.setAttribute("fill", "none");
    }
    if (elem) {
        elem.setAttribute("stroke", inputCuloareContur.value);
        elem.setAttribute("stroke-width", inputGrosimeContur.value);
        if (elem.tagName !== "line" && elem.tagName !== "polyline") {
            elem.setAttribute("fill", inputCuloareUmplere.value);
        } else {
            elem.setAttribute("fill", "none");
        }
    }
    return elem;
}

function actualizareFormaDesen(elem, xStart, yStart, xCurent, yCurent) {
    if (!elem) return;
    if (elem.tagName === "line") {
        elem.setAttribute("x2", xCurent);
        elem.setAttribute("y2", yCurent);
    } else if (elem.tagName === "rect") {
        const x = Math.min(xStart, xCurent);
        const y = Math.min(yStart, yCurent);
        const w = Math.abs(xCurent - xStart);
        const h = Math.abs(yCurent - yStart);
        elem.setAttribute("x", x);
        elem.setAttribute("y", y);
        elem.setAttribute("width", w);
        elem.setAttribute("height", h);
    } else if (elem.tagName === "ellipse") {
        const rx = Math.abs(xCurent - xStart);
        const ry = Math.abs(yCurent - yStart);
        elem.setAttribute("rx", rx);
        elem.setAttribute("ry", ry);
    } else if (elem.tagName === "polyline") {
        const vechi = elem.getAttribute("points");
        const noi = vechi + " " + xCurent + "," + yCurent;
        elem.setAttribute("points", noi);
    }
}

function selectieElement(elem) {
    stergereSelectie();
    elementSelectat = elem;
    if (elementSelectat) {
        elementSelectat.classList.add("element-selectat");
    }
    stergerePuncteEditare();
    if (elem && elem.tagName === "polyline") {
        afisarePuncteEditare(elem);
    }
}

function mutareElementSvg(elem, dx, dy) {
    if (!elem) return;
    const tag = elem.tagName;
    if (tag === "rect") {
        const x = parseFloat(elem.getAttribute("x")) + dx;
        const y = parseFloat(elem.getAttribute("y")) + dy;
        elem.setAttribute("x", x);
        elem.setAttribute("y", y);
    } else if (tag === "ellipse") {
        const cx = parseFloat(elem.getAttribute("cx")) + dx;
        const cy = parseFloat(elem.getAttribute("cy")) + dy;
        elem.setAttribute("cx", cx);
        elem.setAttribute("cy", cy);
    } else if (tag === "line") {
        const x1 = parseFloat(elem.getAttribute("x1")) + dx;
        const y1 = parseFloat(elem.getAttribute("y1")) + dy;
        const x2 = parseFloat(elem.getAttribute("x2")) + dx;
        const y2 = parseFloat(elem.getAttribute("y2")) + dy;
        elem.setAttribute("x1", x1);
        elem.setAttribute("y1", y1);
        elem.setAttribute("x2", x2);
        elem.setAttribute("y2", y2);
    } else if (tag === "polyline") {
        const sir = elem.getAttribute("points");
        const puncte = sir.trim().split(" ").map(p => p.split(",").map(Number));
        const mutat = puncte.map(([px, py]) => [px + dx, py + dy]);
        const nou = mutat.map(p => p.join(",")).join(" ");
        elem.setAttribute("points", nou);
        if (grupPuncteEditare && polilinieEditata === elem) {
            const cercuri = grupPuncteEditare.querySelectorAll("circle");
            cercuri.forEach(c => {
                const cx = parseFloat(c.getAttribute("cx")) + dx;
                const cy = parseFloat(c.getAttribute("cy")) + dy;
                c.setAttribute("cx", cx);
                c.setAttribute("cy", cy);
            });
        }
    }
}

function afisarePuncteEditare(polyline) {
    stergerePuncteEditare();
    polilinieEditata = polyline;
    grupPuncteEditare = document.createElementNS(NS_SVG, "g");
    const sir = polyline.getAttribute("points");
    const puncte = sir.trim().split(" ").map(p => p.split(",").map(Number));
    puncte.forEach((p, index) => {
        const x = p[0];
        const y = p[1];
        const cerc = document.createElementNS(NS_SVG, "circle");
        cerc.setAttribute("cx", x);
        cerc.setAttribute("cy", y);
        cerc.setAttribute("r", 4);
        cerc.classList.add("anchor-point");
        cerc.dataset.index = index.toString();
        grupPuncteEditare.appendChild(cerc);
    });
    canvas.appendChild(grupPuncteEditare);
}

function actualizarePunctPolilinie(polyline, indexPunct, nouX, nouY) {
    const sir = polyline.getAttribute("points");
    const puncte = sir.trim().split(" ").map(p => p.split(",").map(Number));
    if (indexPunct >= 0 && indexPunct < puncte.length) {
        puncte[indexPunct][0] = nouX;
        puncte[indexPunct][1] = nouY;
    }
    const nouSir = puncte.map(p => p.join(",")).join(" ");
    polyline.setAttribute("points", nouSir);
}

function aplicareStilSelectat() {
    if (!elementSelectat) return;
    elementSelectat.setAttribute("stroke", inputCuloareContur.value);
    elementSelectat.setAttribute("stroke-width", inputGrosimeContur.value);
    if (elementSelectat.tagName !== "line" && elementSelectat.tagName !== "polyline") {
        elementSelectat.setAttribute("fill", inputCuloareUmplere.value);
    } else {
        elementSelectat.setAttribute("fill", "none");
    }
    salvareLocalStorage();
}

inputCuloareContur.addEventListener("change", () => {
    adaugareStareUndo();
    aplicareStilSelectat();
});
inputGrosimeContur.addEventListener("change", () => {
    adaugareStareUndo();
    aplicareStilSelectat();
});
inputCuloareUmplere.addEventListener("change", () => {
    adaugareStareUndo();
    aplicareStilSelectat();
});

canvas.addEventListener("mousedown", e => {
    const pos = pozitieMouse(e);
    startX = pos.x;
    startY = pos.y;
    actualizareCoordonate(pos);

    if (e.target.classList && e.target.classList.contains("anchor-point")) {
        punctAncorareMutat = e.target;
        indexPunctMutat = parseInt(e.target.dataset.index, 10);
        return;
    }

    if (unealtaCurenta === "selectie" && e.target !== canvas && !(e.target.classList && e.target.classList.contains("anchor-point"))) {
        adaugareStareUndo();
        selectieElement(e.target);
        mutareElement = true;
        pozitieMouseStart = pos;
        return;
    }

    if (unealtaCurenta === "selectie" && e.target === canvas) {
        stergereSelectie();
        stergerePuncteEditare();
        return;
    }

    if (unealtaCurenta !== "selectie") {
        adaugareStareUndo();
        desenare = true;
        elementDesenare = creareForma(startX, startY);
        if (elementDesenare) {
            canvas.appendChild(elementDesenare);
        }
    }
});

canvas.addEventListener("mousemove", e => {
    const pos = pozitieMouse(e);
    actualizareCoordonate(pos);

    if (punctAncorareMutat && polilinieEditata) {
        const nouX = pos.x;
        const nouY = pos.y;
        punctAncorareMutat.setAttribute("cx", nouX);
        punctAncorareMutat.setAttribute("cy", nouY);
        actualizarePunctPolilinie(polilinieEditata, indexPunctMutat, nouX, nouY);
        salvareLocalStorage();
        return;
    }

    if (desenare && elementDesenare) {
        actualizareFormaDesen(elementDesenare, startX, startY, pos.x, pos.y);
        salvareLocalStorage();
    }

    if (mutareElement && elementSelectat && pozitieMouseStart) {
        const dx = pos.x - pozitieMouseStart.x;
        const dy = pos.y - pozitieMouseStart.y;
        mutareElementSvg(elementSelectat, dx, dy);
        pozitieMouseStart = pos;
        salvareLocalStorage();
    }
});

canvas.addEventListener("mouseup", () => {
    desenare = false;
    elementDesenare = null;
    mutareElement = false;
    punctAncorareMutat = null;
    indexPunctMutat = -1;
});

canvas.addEventListener("mouseleave", () => {
    desenare = false;
    elementDesenare = null;
    mutareElement = false;
    punctAncorareMutat = null;
    indexPunctMutat = -1;
});

function exportPng() {
    const serializer = new XMLSerializer();
    let sursa = serializer.serializeToString(canvas);
    if (!sursa.match(/^<svg[^>]+xmlns=/)) {
        sursa = sursa.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    const blobSvg = new Blob([sursa], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blobSvg);
    const img = new Image();
    img.onload = function () {
        const canvasHtml = document.createElement("canvas");
        canvasHtml.width = canvas.clientWidth;
        canvasHtml.height = canvas.clientHeight;
        const ctx = canvasHtml.getContext("2d");
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        const png = canvasHtml.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = png;
        a.download = "desen.png";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };
    img.src = url;
}

function salvaresvg() {
    const serializer = new XMLSerializer();
    let sursa = serializer.serializeToString(canvas);
    if (!sursa.match(/^<svg[^>]+xmlns=/)) {
        sursa = sursa.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    const blobSvg = new Blob([sursa], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blobSvg);
    const a = document.createElement("a");
    a.href = url;
    a.download = "desen.svg";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

window.addEventListener("DOMContentLoaded", () => {
    incarcareLocalStorage();
    actualizareButoaneUnelte();
    statusSalvare.textContent = "Editor gata de folosit";
});
