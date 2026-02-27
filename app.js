// Registrácia offline režimu a inštalácie
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./service-worker.js');
}
let katalog = JSON.parse(localStorage.getItem('easycena_katalog')) || [];
let archiv = JSON.parse(localStorage.getItem('easycena_archiv')) || [];

document.addEventListener('DOMContentLoaded', () => {
    nacitajProfil();
    vykresliKatalog();
    vykresliArchiv();
    obnovRozpracovanuPonuku();
    
    if (document.querySelectorAll('.polozka-riadok').length === 0) {
        pridajRiadok(); 
    }
    prepocitajSumy();
});

// ==========================================
// ROBUSTNÝ AUTOSAVE A ČÍSLOVANIE (NOVÝ SYSTÉM)
// ==========================================
function ulozRozpracovanuPonuku() {
    // Odteraz si pamätáme presné dáta, nie krehké HTML poradie
    const polozky = [];
    document.querySelectorAll('.polozka-riadok').forEach(r => {
        polozky.push({
            kategoria: r.dataset.kategoria || 'material',
            mj: r.dataset.mj || 'ks',
            nazov: r.querySelector('.polozka-nazov').value,
            cena: r.querySelector('.polozka-cena').value,
            mnozstvo: r.querySelector('.polozka-mnozstvo').value
        });
    });

    const zlavy = [];
    document.querySelectorAll('.zlava-riadok').forEach(r => {
        zlavy.push({
            typ: r.querySelector('.zlava-typ').value,
            hodnota: r.querySelector('.zlava-hodnota').value
        });
    });

    const data = {
        cislo: document.getElementById('cislo-ponuky').value,
        meno: document.getElementById('meno-zakaznika').value,
        ulica: document.getElementById('ulica-zakaznika').value,
        mesto: document.getElementById('mesto-zakaznika').value,
        ico: document.getElementById('ico-zakaznika').value,
        dic: document.getElementById('dic-zakaznika').value,
        icdph: document.getElementById('icdph-zakaznika').value,
        telefon: document.getElementById('telefon-zakaznika').value,
        email: document.getElementById('email-zakaznika').value,
        polozky: polozky,
        zlavy: zlavy
    };
    
    localStorage.setItem('easycena_rozpracovana', JSON.stringify(data));
}

function obnovRozpracovanuPonuku() {
    const data = JSON.parse(localStorage.getItem('easycena_rozpracovana'));
    if (data) {
        document.getElementById('cislo-ponuky').value = data.cislo || '';
        document.getElementById('meno-zakaznika').value = data.meno || '';
        document.getElementById('ulica-zakaznika').value = data.ulica || '';
        document.getElementById('mesto-zakaznika').value = data.mesto || '';
        document.getElementById('ico-zakaznika').value = data.ico || '';
        document.getElementById('dic-zakaznika').value = data.dic || '';
        document.getElementById('icdph-zakaznika').value = data.icdph || '';
        document.getElementById('telefon-zakaznika').value = data.telefon || '';
        document.getElementById('email-zakaznika').value = data.email || '';
        
        document.getElementById('zoznam-poloziek').innerHTML = '';
        document.getElementById('zoznam-zliav').innerHTML = '';

        if (data.polozky && Array.isArray(data.polozky)) {
            // Načítanie nového, stabilného formátu
            data.polozky.forEach(p => pridajRiadok(p.kategoria, p.nazov, p.mnozstvo, p.mj, p.cena));
            if (data.zlavy && Array.isArray(data.zlavy)) {
                data.zlavy.forEach(z => pridajZlavu(z.typ, z.hodnota));
            }
        } else if (data.polozkyHTML !== undefined) {
            // ZÁCHRANA: Ak je to stará ponuka z archívu (uložená ako HTML)
            document.getElementById('zoznam-poloziek').innerHTML = data.polozkyHTML;
            document.getElementById('zoznam-zliav').innerHTML = data.zlavyHTML || '';
            document.querySelectorAll('.polozka-riadok, .zlava-riadok').forEach(pripojUdalostiRiadku);
            
            if (data.inputValues) {
                const currentInputs = document.querySelectorAll('#tab-ponuka input, #tab-ponuka select');
                const isOldFormat = data.dic === undefined; // Zistenie, či bola ponuka uložená pred pridaním DIČ
                
                currentInputs.forEach((el, index) => {
                    let oldIndex = index;
                    if (isOldFormat && index >= 5) {
                        if (index === 5) return; // Preskočíme nové DIČ
                        oldIndex = index - 1; // Matematicky posunieme index späť
                    }
                    if (data.inputValues[oldIndex] !== undefined) {
                        el.value = data.inputValues[oldIndex];
                    }
                });
            }
            // Okamžite preuložíme do nového formátu
            ulozRozpracovanuPonuku();
        }
    } else {
        generujNoveCislo();
    }
}

function generujNoveCislo() {
    const rok = new Date().getFullYear();
    let poradie = 1;
    if (archiv.length > 0) {
        const posledneCislo = archiv[0].cislo;
        const casti = posledneCislo.split('-');
        if (casti.length === 3 && casti[1] == rok) {
            poradie = parseInt(casti[2]) + 1;
        }
    }
    document.getElementById('cislo-ponuky').value = `CP-${rok}-${poradie.toString().padStart(3, '0')}`;
}

document.getElementById('tab-ponuka').addEventListener('input', ulozRozpracovanuPonuku);

// ==========================================
// PRACOVNÁ PLOCHA
// ==========================================
document.getElementById('pridat-polozku-btn').addEventListener('click', () => {
    pridajRiadok();
    ulozRozpracovanuPonuku();
});

function pridajRiadok(kategoria = 'material', nazov = '', mnozstvo = 1, mj = 'ks', cena = '') {
    const div = document.createElement('div');
    div.className = 'polozka-riadok flex-row';
    
    div.dataset.kategoria = kategoria;
    div.dataset.mj = mj;
    
    div.innerHTML = `
        <input type="text" class="polozka-nazov" placeholder="Názov položky (Balíčka)" value="${nazov}" style="flex: 3;">
        <input type="number" class="polozka-cena" value="${cena}" min="0" step="0.01" style="flex: 1.2;" placeholder="€/MJ">
        <input type="number" class="polozka-mnozstvo" value="${mnozstvo}" min="1" style="flex: 0.8;" placeholder="Počet">
        <button type="button" class="btn-danger btn-small zmazat-riadok-btn" style="flex: 0.5;">X</button>
    `;
    document.getElementById('zoznam-poloziek').appendChild(div);
    pripojUdalostiRiadku(div);
}

document.getElementById('pridat-zlavu-btn').addEventListener('click', () => {
    pridajZlavu();
    ulozRozpracovanuPonuku();
});

function pridajZlavu(typ = 'globalna', hodnota = 0) {
    const div = document.createElement('div');
    div.className = 'zlava-riadok flex-row';
    div.innerHTML = `
        <select class="zlava-typ" style="flex: 2;">
            <option value="zariadenie" ${typ==='zariadenie'?'selected':''}>Na zariadenia</option>
            <option value="material" ${typ==='material'?'selected':''}>Na materiál</option>
            <option value="praca" ${typ==='praca'?'selected':''}>Na prácu</option>
            <option value="globalna" ${typ==='globalna'?'selected':''}>Na celú ponuku</option>
        </select>
        <input type="number" class="zlava-hodnota" value="${hodnota}" min="0" max="100" style="flex: 1;" placeholder="%">
        <button type="button" class="btn-danger btn-small zmazat-riadok-btn" style="flex: 0.5;">X</button>
    `;
    document.getElementById('zoznam-zliav').appendChild(div);
    pripojUdalostiRiadku(div);
}

function pripojUdalostiRiadku(div) {
    div.querySelectorAll('input, select').forEach(input => {
        input.addEventListener('input', prepocitajSumy);
    });
    
    div.querySelector('.zmazat-riadok-btn').addEventListener('click', () => {
        div.remove();
        prepocitajSumy();
        ulozRozpracovanuPonuku();
    });
    
    const nazovInput = div.querySelector('.polozka-nazov');
    if (nazovInput) {
        nazovInput.addEventListener('focus', (e) => ukazNasepkavac(e.target, true));
        nazovInput.addEventListener('input', (e) => ukazNasepkavac(e.target, false));
        nazovInput.addEventListener('blur', () => setTimeout(schovajNasepkavac, 250));
    }
}

document.getElementById('nova-ponuka-btn').addEventListener('click', () => {
    if(confirm('Vymazať ponuku a začať novú?')) {
        document.querySelectorAll('#tab-ponuka input:not([type="checkbox"])').forEach(i => i.value = '');
        document.getElementById('zoznam-poloziek').innerHTML = '';
        document.getElementById('zoznam-zliav').innerHTML = '';
        pridajRiadok();
        generujNoveCislo();
        prepocitajSumy();
        ulozRozpracovanuPonuku();
    }
});

// ==========================================
// UNIVERZÁLNY NAŠEPKÁVAČ 
// ==========================================
let nasepkavacDiv = document.getElementById('vlastny-nasepkavac');
if (!nasepkavacDiv) {
    nasepkavacDiv = document.createElement('div');
    nasepkavacDiv.id = 'vlastny-nasepkavac';
    document.body.appendChild(nasepkavacDiv);
}

function ukazNasepkavac(inputElement, vsetko = false) {
    const hodnota = inputElement.value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    nasepkavacDiv.innerHTML = '';
    
    const jeVBaliku = inputElement.classList.contains('b-nazov');
    
    const zoradenyKatalog = [...katalog].sort((a, b) => a.nazov.localeCompare(b.nazov, 'sk'));
    const zhody = zoradenyKatalog.filter(p => {
        if (jeVBaliku && p.typ === 'balik') return false;
        const nazovBezDiakritiky = p.nazov.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        return vsetko || nazovBezDiakritiky.includes(hodnota);
    });
    
    if (zhody.length > 0) {
        zhody.forEach(polozka => {
            const div = document.createElement('div');
            div.className = 'nasepkavac-polozka';
            
            if (polozka.typ === 'balik' && !jeVBaliku) {
                const pocet = polozka.polozky ? polozka.polozky.length : 0;
                div.innerHTML = `<strong>📦 ${polozka.nazov}</strong> <small>(${pocet} položiek)</small>`;
            } else {
                div.innerText = `${polozka.nazov} - ${polozka.cena} € / ${polozka.mj || 'ks'}`;
            }
            
            div.onmousedown = (e) => {
                e.preventDefault(); 
                
                if (jeVBaliku) {
                    const riadok = inputElement.closest('.balik-polozka-riadok');
                    inputElement.value = polozka.nazov;
                    riadok.querySelector('.b-cena').value = polozka.cena;
                    riadok.querySelector('.b-kat').value = polozka.kategoria;
                    if(riadok.querySelector('.b-mj') && polozka.mj) {
                        riadok.querySelector('.b-mj').value = polozka.mj;
                    }
                } else {
                    const riadok = inputElement.closest('.polozka-riadok');
                    
                    if (polozka.typ === 'balik' && polozka.polozky) {
                        polozka.polozky.forEach((p, i) => {
                            if (i === 0) {
                                inputElement.value = p.nazov;
                                riadok.querySelector('.polozka-cena').value = p.cena;
                                riadok.querySelector('.polozka-mnozstvo').value = p.mnozstvo;
                                riadok.dataset.kategoria = p.kategoria;
                                riadok.dataset.mj = p.mj;
                            } else {
                                pridajRiadok(p.kategoria, p.nazov, p.mnozstvo, p.mj, p.cena);
                            }
                        });
                    } else {
                        inputElement.value = polozka.nazov;
                        riadok.querySelector('.polozka-cena').value = polozka.cena;
                        riadok.dataset.kategoria = polozka.kategoria;
                        riadok.dataset.mj = polozka.mj || 'ks';
                    }
                    prepocitajSumy();
                    ulozRozpracovanuPonuku();
                }
                schovajNasepkavac();
            };
            nasepkavacDiv.appendChild(div);
        });
        
        const rect = inputElement.getBoundingClientRect();
        nasepkavacDiv.style.left = rect.left + window.scrollX + 'px';
        nasepkavacDiv.style.top = rect.bottom + window.scrollY + 'px';
        nasepkavacDiv.style.width = rect.width + 'px';
        nasepkavacDiv.style.display = 'block';
    } else {
        schovajNasepkavac();
    }
}
function schovajNasepkavac() { nasepkavacDiv.style.display = 'none'; }

// ==========================================
// MATEMATIKA
// ==========================================
function prepocitajSumy() {
    let hrubeSumy = { zariadenie: 0, material: 0, praca: 0 };
    let celkovaSumaPred = 0;

    document.querySelectorAll('.polozka-riadok').forEach(riadok => {
        const kategoria = riadok.dataset.kategoria || 'material';
        const mnoz = parseFloat(riadok.querySelector('.polozka-mnozstvo').value) || 0;
        const cena = parseFloat(riadok.querySelector('.polozka-cena').value) || 0;
        
        if(hrubeSumy[kategoria] !== undefined) {
            hrubeSumy[kategoria] += (mnoz * cena);
            celkovaSumaPred += (mnoz * cena);
        }
    });

    let zlavyPerc = { zariadenie: 0, material: 0, praca: 0, globalna: 0 };
    document.querySelectorAll('.zlava-riadok').forEach(riadok => {
        const typ = riadok.querySelector('.zlava-typ').value;
        const hodnota = parseFloat(riadok.querySelector('.zlava-hodnota').value) || 0;
        if(typ && hodnota > 0) zlavyPerc[typ] += hodnota;
    });

    let aplikovaneZlavyHtml = '';
    let zakladPredGlobalnou = 0;

    ['zariadenie', 'material', 'praca'].forEach(kat => {
        let medzisucet = hrubeSumy[kat];
        if (zlavyPerc[kat] > 0 && medzisucet > 0) {
            let zlavaSuma = medzisucet * (zlavyPerc[kat] / 100);
            medzisucet -= zlavaSuma;
            let nazovKat = kat === 'zariadenie' ? 'Zariadenia' : kat === 'material' ? 'Materiál' : 'Práca';
            aplikovaneZlavyHtml += `<div class="zlavovy-riadok"><span>Zľava na ${nazovKat} (${zlavyPerc[kat]}%):</span><span>-${zlavaSuma.toFixed(2)} €</span></div>`;
        }
        zakladPredGlobalnou += medzisucet;
    });

    let zakladBezDPH = zakladPredGlobalnou;
    if (zlavyPerc.globalna > 0 && zakladPredGlobalnou > 0) {
        let globalZlavaSuma = zakladPredGlobalnou * (zlavyPerc.globalna / 100);
        zakladBezDPH -= globalZlavaSuma;
        aplikovaneZlavyHtml += `<div class="zlavovy-riadok"><span>Globálna zľava z celku (${zlavyPerc.globalna}%):</span><span>-${globalZlavaSuma.toFixed(2)} €</span></div>`;
    }

    const platcaDPH = document.getElementById('som-platca-dph').checked;
    let sumaDPH = 0;
    let konecnaSuma = zakladBezDPH;

    if (platcaDPH) {
        sumaDPH = zakladBezDPH * 0.23;
        konecnaSuma = zakladBezDPH + sumaDPH;
        document.getElementById('zobrazenie-zaklad-bez-dph').style.display = 'flex';
        document.getElementById('zobrazenie-dph').style.display = 'flex';
    } else {
        document.getElementById('zobrazenie-zaklad-bez-dph').style.display = 'none';
        document.getElementById('zobrazenie-dph').style.display = 'none';
    }

    document.getElementById('suma-pred-zlavami').innerText = celkovaSumaPred.toFixed(2) + ' €';
    document.getElementById('zobrazenie-aplikovanych-zliav').innerHTML = aplikovaneZlavyHtml;
    document.getElementById('zaklad-bez-dph').innerText = zakladBezDPH.toFixed(2) + ' €';
    document.getElementById('hodnota-dph').innerText = sumaDPH.toFixed(2) + ' €';
    document.getElementById('konecna-suma').innerText = konecnaSuma.toFixed(2);
}

// ==========================================
// SPRÁVA KATALÓGU A BALÍČKOV
// ==========================================

document.getElementById('btn-typ-polozka').addEventListener('click', () => {
    document.getElementById('btn-typ-polozka').className = 'btn-primary btn-small';
    document.getElementById('btn-typ-balik').className = 'btn-secondary btn-small';
    document.getElementById('katalog-sekcia-polozka').style.display = 'block';
    document.getElementById('katalog-sekcia-balik').style.display = 'none';
    document.getElementById('katalog-typ-vstupu').value = 'polozka';
});

document.getElementById('btn-typ-balik').addEventListener('click', () => {
    document.getElementById('btn-typ-balik').className = 'btn-primary btn-small';
    document.getElementById('btn-typ-polozka').className = 'btn-secondary btn-small';
    document.getElementById('katalog-sekcia-polozka').style.display = 'none';
    document.getElementById('katalog-sekcia-balik').style.display = 'block';
    document.getElementById('katalog-typ-vstupu').value = 'balik';
    
    if(document.getElementById('zoznam-poloziek-balika').children.length === 0) {
        pridajRiadokDoBalika();
    }
});

document.getElementById('pridat-do-balika-btn').addEventListener('click', () => {
    pridajRiadokDoBalika();
});

function pridajRiadokDoBalika(kategoria='material', nazov='', mnoz=1, mj='ks', cena='') {
    const div = document.createElement('div');
    div.className = 'balik-polozka-riadok flex-row';
    div.style.marginBottom = '5px';
    div.innerHTML = `
        <select class="b-kat" style="flex: 1; padding: 6px; font-size: 14px;">
            <option value="zariadenie" ${kategoria==='zariadenie'?'selected':''}>Zariadenie</option>
            <option value="material" ${kategoria==='material'?'selected':''}>Materiál</option>
            <option value="praca" ${kategoria==='praca'?'selected':''}>Práca</option>
        </select>
        <input type="text" class="b-nazov" value="${nazov}" placeholder="Názov" style="flex: 2; padding: 6px; font-size: 14px;">
        <input type="number" class="b-mnoz" value="${mnoz}" placeholder="Mn." style="flex: 0.8; padding: 6px; font-size: 14px;">
        <select class="b-mj" style="flex: 0.8; padding: 6px; font-size: 14px;">
            <option value="ks" ${mj==='ks'?'selected':''}>ks</option>
            <option value="m" ${mj==='m'?'selected':''}>m</option>
            <option value="m2" ${mj==='m2'?'selected':''}>m²</option>
            <option value="hod" ${mj==='hod'?'selected':''}>hod</option>
            <option value="bal" ${mj==='bal'?'selected':''}>bal</option>
            <option value="kpl" ${mj==='kpl'?'selected':''}>kpl</option>
        </select>
        <input type="number" class="b-cena" value="${cena}" placeholder="€" style="flex: 1; padding: 6px; font-size: 14px;">
        <button type="button" class="btn-danger btn-small" onclick="this.parentElement.remove()" style="padding: 6px;">X</button>
    `;
    document.getElementById('zoznam-poloziek-balika').appendChild(div);
    
    const nazovInput = div.querySelector('.b-nazov');
    nazovInput.addEventListener('focus', (e) => ukazNasepkavac(e.target, true));
    nazovInput.addEventListener('input', (e) => ukazNasepkavac(e.target, false));
    nazovInput.addEventListener('blur', () => setTimeout(schovajNasepkavac, 250));
}

document.getElementById('ulozit-do-katalogu-btn').addEventListener('click', () => {
    const rezim = document.getElementById('katalog-typ-vstupu').value;
    const upravaId = document.getElementById('katalog-uprava-id').value;
    
    if (rezim === 'polozka') {
        const kategoria = document.getElementById('katalog-kategoria').value;
        const nazov = document.getElementById('katalog-nazov').value.trim();
        const mj = document.getElementById('katalog-mj').value;
        const cena = parseFloat(document.getElementById('katalog-cena').value);

        if (nazov && !isNaN(cena)) {
            if (upravaId !== "") {
                katalog[parseInt(upravaId)] = { typ: 'polozka', kategoria, nazov, mj, cena };
            } else {
                katalog.push({ typ: 'polozka', kategoria, nazov, mj, cena });
            }
            dokonciUlozenieKatalogu();
        } else {
            alert('Vyplň názov a platnú cenu.');
        }
    } else {
        const nazovBalika = document.getElementById('balik-nazov').value.trim();
        const riadkyBalika = document.querySelectorAll('.balik-polozka-riadok');
        let polozkyUlozene = [];
        
        riadkyBalika.forEach(r => {
            const kat = r.querySelector('.b-kat').value;
            const naz = r.querySelector('.b-nazov').value.trim();
            const mnoz = parseFloat(r.querySelector('.b-mnoz').value) || 1;
            const mj = r.querySelector('.b-mj').value;
            const cena = parseFloat(r.querySelector('.b-cena').value) || 0;
            
            if (naz) {
                polozkyUlozene.push({ kategoria: kat, nazov: naz, mnozstvo: mnoz, mj: mj, cena: cena });
            }
        });
        
        if (nazovBalika && polozkyUlozene.length > 0) {
            if (upravaId !== "") {
                katalog[parseInt(upravaId)] = { typ: 'balik', nazov: nazovBalika, polozky: polozkyUlozene };
            } else {
                katalog.push({ typ: 'balik', nazov: nazovBalika, polozky: polozkyUlozene });
            }
            dokonciUlozenieKatalogu();
        } else {
            alert('Zadaj názov balíčka a aspoň jednu platnú položku dovnútra.');
        }
    }
});

function dokonciUlozenieKatalogu() {
    localStorage.setItem('easycena_katalog', JSON.stringify(katalog));
    vykresliKatalog();
    
    document.getElementById('katalog-uprava-id').value = "";
    document.getElementById('katalog-nazov').value = '';
    document.getElementById('katalog-cena').value = '';
    document.getElementById('balik-nazov').value = '';
    document.getElementById('zoznam-poloziek-balika').innerHTML = '';
    document.getElementById('zrusit-upravu-btn').style.display = 'none';
    document.getElementById('katalog-form-nadpis').innerText = 'Pridať do katalógu';
    document.getElementById('btn-typ-polozka').click(); 
    alert('Uložené do katalógu.');
}

function vykresliKatalog() {
    const zoznam = document.getElementById('zoznam-v-katalogu');
    zoznam.innerHTML = '';
    
    const zoradenyKatalog = [...katalog].sort((a, b) => a.nazov.localeCompare(b.nazov, 'sk'));
    
    zoradenyKatalog.forEach((polozka) => {
        const povodnyIndex = katalog.indexOf(polozka);
        const div = document.createElement('div');
        div.style.borderBottom = "1px solid #e5e7eb";
        div.style.padding = "10px 0";
        div.style.display = "flex";
        div.style.justifyContent = "space-between";
        div.style.alignItems = "center";
        
        if (polozka.typ === 'balik') {
            const pocet = polozka.polozky ? polozka.polozky.length : 0;
            const sumaBalika = polozka.polozky.reduce((sum, p) => sum + (p.cena * p.mnozstvo), 0);
            div.innerHTML = `
                <div><strong>📦 ${polozka.nazov}</strong><br><small>Balíček (${pocet} položiek) - cca ${sumaBalika.toFixed(2)} €</small></div>
                <div>
                    <button class="btn-secondary btn-small" onclick="upravKatalog(${povodnyIndex})">✏️</button>
                    <button class="btn-danger btn-small" onclick="zmazZKatalogu(${povodnyIndex})">X</button>
                </div>
            `;
        } else {
            let ikona = polozka.kategoria === 'zariadenie' ? '⚙️' : polozka.kategoria === 'material' ? '🧱' : '🔧';
            div.innerHTML = `
                <div><strong>${ikona} ${polozka.nazov}</strong><br><small>${polozka.cena.toFixed(2)} € / ${polozka.mj || 'ks'}</small></div>
                <div>
                    <button class="btn-secondary btn-small" onclick="upravKatalog(${povodnyIndex})">✏️</button>
                    <button class="btn-danger btn-small" onclick="zmazZKatalogu(${povodnyIndex})">X</button>
                </div>
            `;
        }
        zoznam.appendChild(div);
    });
}

function upravKatalog(index) {
    const p = katalog[index];
    
    document.getElementById('katalog-uprava-id').value = index;
    document.getElementById('zrusit-upravu-btn').style.display = 'block';
    window.scrollTo(0, 0);

    if (p.typ === 'balik') {
        document.getElementById('katalog-form-nadpis').innerText = 'Úprava balíčka';
        
        document.getElementById('btn-typ-balik').className = 'btn-primary btn-small';
        document.getElementById('btn-typ-polozka').className = 'btn-secondary btn-small';
        document.getElementById('katalog-sekcia-polozka').style.display = 'none';
        document.getElementById('katalog-sekcia-balik').style.display = 'block';
        document.getElementById('katalog-typ-vstupu').value = 'balik';

        document.getElementById('balik-nazov').value = p.nazov;
        
        const zoznamBalika = document.getElementById('zoznam-poloziek-balika');
        zoznamBalika.innerHTML = ''; 
        
        p.polozky.forEach(pol => {
            pridajRiadokDoBalika(pol.kategoria, pol.nazov, pol.mnozstvo, pol.mj, pol.cena);
        });
        
    } else {
        document.getElementById('katalog-form-nadpis').innerText = 'Úprava položky';
        
        document.getElementById('btn-typ-polozka').className = 'btn-primary btn-small';
        document.getElementById('btn-typ-balik').className = 'btn-secondary btn-small';
        document.getElementById('katalog-sekcia-polozka').style.display = 'block';
        document.getElementById('katalog-sekcia-balik').style.display = 'none';
        document.getElementById('katalog-typ-vstupu').value = 'polozka';

        document.getElementById('katalog-kategoria').value = p.kategoria;
        document.getElementById('katalog-nazov').value = p.nazov;
        if(p.mj) document.getElementById('katalog-mj').value = p.mj;
        document.getElementById('katalog-cena').value = p.cena;
    }
}

document.getElementById('zrusit-upravu-btn').addEventListener('click', () => {
    document.getElementById('katalog-uprava-id').value = "";
    document.getElementById('katalog-nazov').value = "";
    document.getElementById('katalog-cena').value = "";
    document.getElementById('balik-nazov').value = "";
    document.getElementById('zoznam-poloziek-balika').innerHTML = '';
    document.getElementById('zrusit-upravu-btn').style.display = 'none';
    document.getElementById('katalog-form-nadpis').innerText = 'Pridať do katalógu';
    document.getElementById('btn-typ-polozka').click();
});

function zmazZKatalogu(index) {
    if(confirm("Zmazať z katalógu?")) {
        katalog.splice(index, 1);
        localStorage.setItem('easycena_katalog', JSON.stringify(katalog));
        vykresliKatalog();
    }
}

// ==========================================
// ARCHÍV
// ==========================================
document.getElementById('ulozit-archiv-btn').addEventListener('click', () => {
    ulozRozpracovanuPonuku();
    const data = JSON.parse(localStorage.getItem('easycena_rozpracovana'));
    
    data.id = Date.now();
    data.datum = new Date().toLocaleDateString('sk-SK');
    data.sumaZobrazena = document.getElementById('konecna-suma').innerText;
    
    archiv.unshift(data);
    localStorage.setItem('easycena_archiv', JSON.stringify(archiv));
    vykresliArchiv();
    
    alert('Uložené v archíve.');
});

function vykresliArchiv() {
    const zoznam = document.getElementById('zoznam-archivu');
    zoznam.innerHTML = '';
    archiv.forEach(ponuka => {
        const div = document.createElement('div');
        div.style.borderBottom = "1px solid #e5e7eb";
        div.style.padding = "15px 0";
        div.innerHTML = `
            <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                <strong style="color:#0056b3;">${ponuka.cislo || 'Bez-čísla'}</strong>
                <strong>${ponuka.sumaZobrazena} €</strong>
            </div>
            <div style="margin-bottom:10px; color:#4b5563;">${ponuka.meno || 'Neznámy zákazník'} (${ponuka.datum})</div>
            <div style="display:flex; gap:10px;">
                <button class="btn-secondary btn-small" onclick="nacitajZArchivu(${ponuka.id})" style="flex:1;">Otvoriť</button>
                <button class="btn-danger btn-small" onclick="zmazZArchivu(${ponuka.id})">Zmazať</button>
            </div>
        `;
        zoznam.appendChild(div);
    });
}

function zmazZArchivu(id) {
    if(confirm('Naozaj zmazať z archívu?')) {
        archiv = archiv.filter(p => p.id !== id);
        localStorage.setItem('easycena_archiv', JSON.stringify(archiv));
        vykresliArchiv();
    }
}

function nacitajZArchivu(id) {
    if(!confirm('Aktuálne rozpísaná ponuka sa prepíše. Pokračovať?')) return;
    const ponuka = archiv.find(p => p.id === id);
    if(ponuka) {
        localStorage.setItem('easycena_rozpracovana', JSON.stringify(ponuka));
        obnovRozpracovanuPonuku();
        prepocitajSumy();
        document.querySelector('.nav-item').click();
    }
}

// ==========================================
// PROFIL A ZÁLOHA
// ==========================================
document.getElementById('som-platca-dph').addEventListener('change', function() {
    document.getElementById('moje-ic-dph').style.display = this.checked ? 'block' : 'none';
    prepocitajSumy();
});

document.getElementById('ulozit-profil-btn').addEventListener('click', () => {
    const profil = {
        firma: document.getElementById('moja-firma').value,
        ulica: document.getElementById('moja-ulica').value,
        mesto: document.getElementById('moje-mesto').value,
        ico: document.getElementById('moje-ico').value,
        dic: document.getElementById('moje-dic').value,
        dph: document.getElementById('som-platca-dph').checked,
        icdph: document.getElementById('moje-ic-dph').value,
        telefon: document.getElementById('moj-telefon').value,
        email: document.getElementById('moj-email').value
    };
    localStorage.setItem('easycena_profil', JSON.stringify(profil));
    alert('Profil uložený.');
});

function nacitajProfil() {
    const profil = JSON.parse(localStorage.getItem('easycena_profil'));
    if (profil) {
        document.getElementById('moja-firma').value = profil.firma || '';
        document.getElementById('moja-ulica').value = profil.ulica || '';
        document.getElementById('moje-mesto').value = profil.mesto || '';
        document.getElementById('moje-ico').value = profil.ico || '';
        document.getElementById('moje-dic').value = profil.dic || '';
        document.getElementById('som-platca-dph').checked = profil.dph || false;
        document.getElementById('moje-ic-dph').value = profil.icdph || '';
        document.getElementById('moje-ic-dph').style.display = profil.dph ? 'block' : 'none';
        document.getElementById('moj-telefon').value = profil.telefon || '';
        document.getElementById('moj-email').value = profil.email || '';
    }
}

document.getElementById('export-btn').addEventListener('click', () => {
    const data = {
        profil: JSON.parse(localStorage.getItem('easycena_profil')),
        katalog: JSON.parse(localStorage.getItem('easycena_katalog')),
        archiv: JSON.parse(localStorage.getItem('easycena_archiv'))
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", "easycena_zaloha.json");
    dlAnchorElem.click();
});

document.getElementById('import-btn').addEventListener('click', () => {
    const file = document.getElementById('import-file').files[0];
    if (!file) { alert("Prosím, najprv vyber súbor na import."); return; }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            if (data.profil) localStorage.setItem('easycena_profil', JSON.stringify(data.profil));
            if (data.katalog) localStorage.setItem('easycena_katalog', JSON.stringify(data.katalog));
            if (data.archiv) localStorage.setItem('easycena_archiv', JSON.stringify(data.archiv));
            alert("Dáta boli úspešne importované! Aplikácia sa teraz obnoví.");
            location.reload();
        } catch(err) { 
            alert("Chyba pri čítaní súboru. Uisti sa, že nahrávaš správny .json súbor so zálohou."); 
        }
    };
    reader.readAsText(file);
});


// ==========================================
// GENEROVANIE PDF (S PODPOROU LOGA)
// ==========================================
async function vygenerujPDF(akcia) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    try {
        doc.addFileToVFS("Roboto-Regular.ttf", robotoFontBase64);
        doc.addFont("Roboto-Regular.ttf", "Roboto", "normal");
    } catch(e) {} 
    
    doc.setFont("Roboto-Regular", "normal");
    
    let y = 20;
    const cislo = document.getElementById('cislo-ponuky').value;
    
    // INTELIGENTNÁ HLAVIČKA
    if (typeof logoFirmyBase64 !== 'undefined' && logoFirmyBase64 !== '') {
        // Ak máme logo, vložíme ho vľavo hore
        doc.addImage(logoFirmyBase64, 'PNG', 20, 10, 40, 15);
        
        // Nadpis dáme elegantne doprava
        doc.setFontSize(22);
        doc.setTextColor(0, 86, 179);
        doc.text('CENOVÁ PONUKA', 190, 18, { align: "right" });
        if(cislo) { 
            doc.setFontSize(13); 
            doc.setTextColor(120, 120, 120); 
            doc.text(cislo, 190, 25, { align: "right" }); 
        }
        y = 40; // Posunieme zvyšok textu nižšie, aby neprekrýval logo
    } else {
        // Ak logo nemáme, použijeme pôvodný stredový dizajn
        doc.setFontSize(22);
        doc.setTextColor(0, 86, 179);
        doc.text('CENOVÁ PONUKA', 105, y, { align: "center" });
        y += 10;
        if(cislo) { 
            doc.setFontSize(13); 
            doc.setTextColor(120, 120, 120); 
            doc.text(cislo, 105, y, { align: "center" }); 
        }
        y += 18;
    }
    
    doc.setFontSize(10);
    doc.setTextColor(120, 120, 120);
    doc.text('DODÁVATEĽ:', 20, y);
    doc.text('ODBERATEĽ:', 120, y);
    
    y += 6;
    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0); 
    
    doc.text(document.getElementById('moja-firma').value || 'Doplňte si profil', 20, y);
    doc.text(document.getElementById('meno-zakaznika').value || 'Zákazník', 120, y);
    
    y += 6;
    doc.setFontSize(10);
    doc.text(document.getElementById('moja-ulica').value, 20, y);
    doc.text(document.getElementById('ulica-zakaznika').value, 120, y);
    
    y += 6;
    doc.text(document.getElementById('moje-mesto').value, 20, y);
    doc.text(document.getElementById('mesto-zakaznika').value, 120, y);
    
    let riadokDodavatel = y + 8;
    if(document.getElementById('moje-ico').value) { doc.text('IČO: ' + document.getElementById('moje-ico').value, 20, riadokDodavatel); riadokDodavatel += 6;}
    if(document.getElementById('moje-dic').value) { doc.text('DIČ: ' + document.getElementById('moje-dic').value, 20, riadokDodavatel); riadokDodavatel += 6;}
    if(document.getElementById('som-platca-dph').checked && document.getElementById('moje-ic-dph').value) { doc.text('IČ DPH: ' + document.getElementById('moje-ic-dph').value, 20, riadokDodavatel); riadokDodavatel += 6;}
    if(document.getElementById('moj-telefon').value) { doc.text('Tel: ' + document.getElementById('moj-telefon').value, 20, riadokDodavatel); riadokDodavatel += 6;}
    if(document.getElementById('moj-email').value) { doc.text('E-mail: ' + document.getElementById('moj-email').value, 20, riadokDodavatel); }
    
    let riadokOdberatel = y + 8;
    if(document.getElementById('ico-zakaznika').value) { doc.text('IČO: ' + document.getElementById('ico-zakaznika').value, 120, riadokOdberatel); riadokOdberatel += 6; }
    if(document.getElementById('dic-zakaznika').value) { doc.text('DIČ: ' + document.getElementById('dic-zakaznika').value, 120, riadokOdberatel); riadokOdberatel += 6; }
    if(document.getElementById('icdph-zakaznika').value) { doc.text('IČ DPH: ' + document.getElementById('icdph-zakaznika').value, 120, riadokOdberatel); riadokOdberatel += 6; }
    if(document.getElementById('telefon-zakaznika').value) { doc.text('Tel: ' + document.getElementById('telefon-zakaznika').value, 120, riadokOdberatel); riadokOdberatel += 6; }
    if(document.getElementById('email-zakaznika').value) { doc.text('E-mail: ' + document.getElementById('email-zakaznika').value, 120, riadokOdberatel); }
    
    y = Math.max(riadokDodavatel, riadokOdberatel) + 15;
    
    doc.setTextColor(100, 100, 100);
    const dnes = new Date();
    doc.text('Dátum vystavenia: ' + dnes.toLocaleDateString('sk-SK'), 20, y);
    const platnost = new Date(); platnost.setDate(platnost.getDate() + 30);
    doc.text('Platnosť ponuky do: ' + platnost.toLocaleDateString('sk-SK'), 120, y);
    y += 15;
    doc.setTextColor(0, 0, 0);

    function vykresliBlok(nadpis, hlKategoria, zlavaKat) {
        let platneRiadky = [];
        let sumaBloku = 0;
        
        document.querySelectorAll('.polozka-riadok').forEach(r => {
            const kategoria = r.dataset.kategoria || 'material';
            if (kategoria === hlKategoria) {
                const nazov = r.querySelector('.polozka-nazov').value;
                const mnoz = parseFloat(r.querySelector('.polozka-mnozstvo').value) || 0;
                const mj = r.dataset.mj || 'ks';
                const cena = parseFloat(r.querySelector('.polozka-cena').value) || 0;
                if(nazov && mnoz > 0) {
                    platneRiadky.push({nazov, mnoz, mj, cena, spolu: mnoz * cena});
                    sumaBloku += (mnoz * cena);
                }
            }
        });
        
        if(platneRiadky.length === 0) return 0;
        if(y > 250) { doc.addPage(); y = 20; }
        
        doc.setFontSize(11);
        doc.setTextColor(0, 86, 179); 
        doc.text(nadpis.toUpperCase(), 20, y);
        doc.setFontSize(9);
        doc.setTextColor(150, 150, 150);
        doc.text("Cena/MJ", 150, y, { align: "right" });
        doc.text("Spolu", 188, y, { align: "right" });
        
        y += 3;
        doc.setDrawColor(0, 86, 179);
        doc.line(20, y, 190, y);
        doc.setDrawColor(0, 0, 0);
        y += 7;
        
        doc.setFontSize(10);
        platneRiadky.forEach(p => {
            if(y > 270) { doc.addPage(); y = 20; }
            doc.setTextColor(0, 0, 0);
            doc.text(p.nazov, 20, y);
            
            doc.setTextColor(120, 120, 120);
            doc.text(`${p.mnoz} ${p.mj}`, 115, y); 
            
            doc.setTextColor(0, 0, 0);
            doc.text(`${p.cena.toFixed(2)} €`, 150, y, { align: "right" });
            doc.text(`${p.spolu.toFixed(2)} €`, 188, y, { align: "right" });
            
            doc.setDrawColor(230, 230, 230);
            doc.line(20, y+2, 190, y+2);
            doc.setDrawColor(0,0,0);
            y += 8;
        });
        
        if (zlavaKat > 0) {
            const hodnotaZlavy = sumaBloku * (zlavaKat / 100);
            doc.setTextColor(220, 38, 38);
            doc.text(`Zľava ${zlavaKat}%:`, 150, y, { align: "right" });
            doc.text(`-${hodnotaZlavy.toFixed(2)} €`, 188, y, { align: "right" });
            y += 6;
            sumaBloku -= hodnotaZlavy;
            doc.setTextColor(0, 0, 0);
        }
        
        doc.setFontSize(11);
        doc.setTextColor(50, 50, 50);
        doc.text(`Medzisúčet:`, 150, y, { align: "right" });
        doc.text(`${sumaBloku.toFixed(2)} €`, 188, y, { align: "right" });
        y += 15;
        
        return sumaBloku;
    }
    
    let zlavyPerc = { zariadenie: 0, material: 0, praca: 0, globalna: 0 };
    document.querySelectorAll('.zlava-riadok').forEach(r => {
        const typ = r.querySelector('.zlava-typ').value;
        const hodnota = parseFloat(r.querySelector('.zlava-hodnota').value) || 0;
        if(typ && hodnota > 0) zlavyPerc[typ] += hodnota;
    });

    let zakladSuma = 0;
    zakladSuma += vykresliBlok('Zariadenia', 'zariadenie', zlavyPerc.zariadenie);
    zakladSuma += vykresliBlok('Inštalačný materiál', 'material', zlavyPerc.material);
    zakladSuma += vykresliBlok('Práca a Služby', 'praca', zlavyPerc.praca);
    
    if(y > 240) { doc.addPage(); y = 20; }
    
    y += 10;
    doc.setDrawColor(150, 150, 150);
    doc.line(100, y-5, 190, y-5); 
    doc.setDrawColor(0, 0, 0);
    
    if(zlavyPerc.globalna > 0) {
        const hodnotaGlo = zakladSuma * (zlavyPerc.globalna / 100);
        doc.setTextColor(220, 38, 38);
        doc.text(`Dodatočná zľava z celku (${zlavyPerc.globalna}%):`, 150, y, { align: "right" });
        doc.text(`-${hodnotaGlo.toFixed(2)} €`, 188, y, { align: "right" });
        zakladSuma -= hodnotaGlo;
        doc.setTextColor(0, 0, 0);
        y += 8;
    }
    
    const platca = document.getElementById('som-platca-dph').checked;
    if (platca) {
        doc.setTextColor(100, 100, 100);
        doc.text('Celkom bez DPH:', 150, y, { align: "right" });
        doc.text(zakladSuma.toFixed(2) + ' €', 188, y, { align: "right" });
        y += 6;
        
        const sumaDPH = zakladSuma * 0.23;
        doc.text('DPH (23%):', 150, y, { align: "right" });
        doc.text(sumaDPH.toFixed(2) + ' €', 188, y, { align: "right" });
        y += 8;
        zakladSuma += sumaDPH;
        
        doc.setDrawColor(200, 200, 200);
        doc.line(120, y-4, 190, y-4); 
        doc.setDrawColor(0, 0, 0);
        y += 8;
    }
    
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text('KONEČNÁ SUMA:', 150, y, { align: "right" }); 
    doc.setTextColor(0, 86, 179);
    doc.text(zakladSuma.toFixed(2) + ' €', 188, y, { align: "right" });
    
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text("Poznámka: Konečná cena sa môže líšiť v závislosti od skutočnej spotreby materiálu a dodatočných", 20, 280);
    doc.text("zmien v projekte odsúhlasených zákazníkom, ktoré budú zohľadnené vo finálnej faktúre.", 20, 285);
    
    const nazovSuboru = cislo ? `Ponuka_${cislo}.pdf` : `Cenova_ponuka.pdf`;
    
    if (akcia === 'stiahnut') {
        doc.save(nazovSuboru);
    } else if (akcia === 'zdielat') {
        const pdfBlob = doc.output('blob');
        const subor = new File([pdfBlob], nazovSuboru, { type: 'application/pdf' });
        if (navigator.canShare && navigator.canShare({ files: [subor] })) {
            navigator.share({ files: [subor], title: 'Cenová ponuka' }).catch(console.error);
        } else {
            alert('Zdieľanie nie je podporované. Súbor sa stiahne.');
            doc.save(nazovSuboru);
        }
    }
}

document.getElementById('btn-stiahnut-pdf').addEventListener('click', () => vygenerujPDF('stiahnut'));
document.getElementById('btn-zdielat-pdf').addEventListener('click', () => vygenerujPDF('zdielat'));