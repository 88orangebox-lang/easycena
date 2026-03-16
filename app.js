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
// ROBUSTNÝ AUTOSAVE A ČÍSLOVANIE
// ==========================================
function ulozRozpracovanuPonuku() {
    const polozky = [];
    Array.from(document.getElementById('zoznam-poloziek').children).forEach(dieta => {
        if (dieta.classList.contains('balik-kontajner')) {
            const polozkyBalika = [];
            dieta.querySelectorAll('.polozka-riadok').forEach(r => {
                polozkyBalika.push({
                    kategoria: r.dataset.kategoria || 'material',
                    mj: r.dataset.mj || 'ks',
                    zakladneMnozstvo: r.dataset.zakladneMnozstvo || 0,
                    nazov: r.querySelector('.polozka-nazov').value,
                    cena: r.querySelector('.polozka-cena').value,
                    mnozstvo: r.querySelector('.polozka-mnozstvo').value
                });
            });
            polozky.push({
                typRiadku: 'balik',
                nazovBalika: dieta.dataset.nazovBalika,
                nasobic: dieta.querySelector('.balik-nasobic').value,
                polozky: polozkyBalika
            });
        } else if (dieta.classList.contains('polozka-riadok')) {
            polozky.push({
                typRiadku: 'polozka',
                kategoria: dieta.dataset.kategoria || 'material',
                mj: dieta.dataset.mj || 'ks',
                nazov: dieta.querySelector('.polozka-nazov').value,
                cena: dieta.querySelector('.polozka-cena').value,
                mnozstvo: dieta.querySelector('.polozka-mnozstvo').value
            });
        }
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
        platnostDo: document.getElementById('platnost-do') ? document.getElementById('platnost-do').value : '',
        poznamka: document.getElementById('ponuka-poznamka') ? document.getElementById('ponuka-poznamka').value : '',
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
        if(document.getElementById('platnost-do')) document.getElementById('platnost-do').value = data.platnostDo || '';
        if(document.getElementById('ponuka-poznamka')) document.getElementById('ponuka-poznamka').value = data.poznamka || '';

        document.getElementById('zoznam-poloziek').innerHTML = '';
        document.getElementById('zoznam-zliav').innerHTML = '';

        if (data.polozky && Array.isArray(data.polozky)) {
            data.polozky.forEach(p => {
                if (p.typRiadku === 'balik') {
                    pridajBalikNaPlochu(p.nazovBalika, p.polozky, p.nasobic);
                } else {
                    pridajRiadok(p.kategoria, p.nazov, p.mnozstvo, p.mj, p.cena);
                }
            });
            if (data.zlavy && Array.isArray(data.zlavy)) {
                data.zlavy.forEach(z => pridajZlavu(z.typ, z.hodnota));
            }
        } else if (data.polozkyHTML !== undefined) {
            document.getElementById('zoznam-poloziek').innerHTML = data.polozkyHTML;
            document.getElementById('zoznam-zliav').innerHTML = data.zlavyHTML || '';
            document.querySelectorAll('.polozka-riadok, .zlava-riadok').forEach(pripojUdalostiRiadku);
            ulozRozpracovanuPonuku();
        }
    } else {
        generujNoveCislo();
    }
}

function generujNoveCislo() {
    let profil = JSON.parse(localStorage.getItem('easycena_profil')) || {};
    let sablona = profil.sablonaCisla || 'CP-{ROK}-{CISLO}';

    let aktualnyRok = new Date().getFullYear();
    let pocitadlo = JSON.parse(localStorage.getItem('pocitadloPonuk')) || { rok: aktualnyRok, pocet: 0 };

    if (pocitadlo.rok !== aktualnyRok) {
        pocitadlo.rok = aktualnyRok;
        pocitadlo.pocet = 0;
    }

    let nasledujuceCislo = pocitadlo.pocet + 1;
    let naformatovaneCislo = nasledujuceCislo.toString().padStart(3, '0');

    let vysledneCislo = sablona.replace('{ROK}', aktualnyRok).replace('{CISLO}', naformatovaneCislo);
    document.getElementById('cislo-ponuky').value = vysledneCislo;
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
        <input type="text" class="polozka-nazov" placeholder="Názov položky (Balíčka)" value="${nazov}" style="flex: 2.5;">
        <div style="position: relative; flex: 1; display: flex;">
            <input type="number" class="polozka-cena" value="${cena}" min="0" step="0.01" style="width: 100%; background-color: #1e1e1e; cursor: pointer; color: #9ca3af; border: 1px solid #4b5563; padding-right: 22px; box-sizing: border-box;" placeholder="€/MJ" readonly title="Klikni pre manuálnu úpravu ceny">
            <span style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); color: #9ca3af; font-weight: bold; pointer-events: none;">€</span>
        </div>
        <div style="display: flex; flex: 1.5; min-width: 120px;">
            <button type="button" class="mnoz-minus" style="padding: 0 10px; border-radius: 6px 0 0 6px; border: 2px solid #9ca3af; border-right: none; margin: 0; font-weight: bold; font-size: 18px; background: #e5e7eb; color: #111827; cursor: pointer;">-</button>
            <input type="number" class="polozka-mnozstvo" value="${mnozstvo}" min="1" style="width: 100%; text-align: center; border-radius: 0; margin: 0; padding: 10px 0; border-left: none; border-right: none;" placeholder="Počet">
            <button type="button" class="mnoz-plus" style="padding: 0 10px; border-radius: 0 6px 6px 0; border: 2px solid #9ca3af; border-left: none; margin: 0; font-weight: bold; font-size: 18px; background: #e5e7eb; color: #111827; cursor: pointer;">+</button>
        </div>
        <button type="button" class="btn-danger btn-small zmazat-riadok-btn" style="flex: 0.5; margin-left: 5px;">X</button>
    `;
    document.getElementById('zoznam-poloziek').appendChild(div);
    pripojUdalostiRiadku(div);
}
function pridajBalikNaPlochu(balikNazov, polozkyBalika, ulozenyNasobic = 1) {
    const kontajner = document.createElement('div');
    kontajner.className = 'balik-kontajner';
    kontajner.dataset.nazovBalika = balikNazov;
    kontajner.style.cssText = 'border: 1px solid #4b5563; border-radius: 8px; padding: 12px; margin-bottom: 15px; background: #1a1a1a; position: relative;';

    // Hlavička balíka
    kontajner.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 1px solid #333; padding-bottom: 10px;">
            <strong style="color: #facc15; font-size: 16px; text-transform: uppercase;">📦 ${balikNazov}</strong>
            <div style="display: flex; align-items: center; gap: 15px;">
                <span style="color: #9ca3af; font-size: 13px;">Celkom:</span>
                <div style="display: flex; width: 110px;">
                    <button type="button" class="balik-minus" style="flex: 1; padding: 6px; border-radius: 6px 0 0 6px; border: none; font-weight: bold; font-size: 16px; background: #374151; color: white; cursor: pointer;">-</button>
                    <input type="text" class="balik-nasobic" value="${ulozenyNasobic}" readonly style="width: 40px; text-align: center; font-weight: bold; border: none; background: #2d2d2d; color: #facc15; font-size: 15px;">
                    <button type="button" class="balik-plus" style="flex: 1; padding: 6px; border-radius: 0 6px 6px 0; border: none; font-weight: bold; font-size: 16px; background: #374151; color: white; cursor: pointer;">+</button>
                </div>
                <button type="button" class="btn-danger btn-small zmazat-balik-btn">X</button>
            </div>
        </div>
        <div class="balik-polozky-obal" style="padding-left: 10px; border-left: 2px solid #333;"></div>
    `;

    document.getElementById('zoznam-poloziek').appendChild(kontajner);
    const obal = kontajner.querySelector('.balik-polozky-obal');

    // Vloženie položiek balíka
    polozkyBalika.forEach(p => {
        const div = document.createElement('div');
        div.className = 'polozka-riadok flex-row v-baliku';
        div.dataset.kategoria = p.kategoria;
        div.dataset.mj = p.mj;
        // Pamatáme si základnú normu pre Pravidlo C
        div.dataset.zakladneMnozstvo = p.zakladneMnozstvo || p.mnozstvo; 
        
        div.innerHTML = `
            <input type="text" class="polozka-nazov" value="${p.nazov}" style="flex: 2.5; background-color: transparent; border: 1px solid #333;">
            <div style="position: relative; flex: 1; display: flex;">
                <input type="number" class="polozka-cena" value="${p.cena}" min="0" step="0.01" style="width: 100%; background-color: #1e1e1e; cursor: pointer; color: #9ca3af; border: 1px solid #4b5563; padding-right: 22px; box-sizing: border-box;" readonly title="Klikni pre manuálnu úpravu">
                <span style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); color: #9ca3af; font-weight: bold; pointer-events: none;">€</span>
            </div>
            <div style="display: flex; flex: 1.5; min-width: 120px;">
                <button type="button" class="mnoz-minus" style="padding: 0 10px; border-radius: 6px 0 0 6px; border: 1px solid #4b5563; border-right: none; margin: 0; background: #374151; color: white; cursor: pointer;">-</button>
                <input type="number" class="polozka-mnozstvo" value="${p.mnozstvo}" min="0" step="0.01" style="width: 100%; text-align: center; border-radius: 0; margin: 0; padding: 10px 0; border: 1px solid #4b5563; border-left: none; border-right: none;" placeholder="Počet">
                <button type="button" class="mnoz-plus" style="padding: 0 10px; border-radius: 0 6px 6px 0; border: 1px solid #4b5563; border-left: none; margin: 0; background: #374151; color: white; cursor: pointer;">+</button>
            </div>
            <button type="button" class="btn-danger btn-small zmazat-riadok-btn" style="flex: 0.5; margin-left: 5px;">X</button>
        `;
        obal.appendChild(div);
        pripojUdalostiRiadku(div); // Aj vnútri balíka fungujú manuálne úpravy!
    });

    // Pravidlo C: Logika Dávkovacieho pripočítavania
    kontajner.querySelector('.zmazat-balik-btn').addEventListener('click', () => {
        kontajner.remove();
        prepocitajSumy();
        ulozRozpracovanuPonuku();
    });

    const inputNasobic = kontajner.querySelector('.balik-nasobic');
    kontajner.querySelector('.balik-plus').addEventListener('click', () => {
        inputNasobic.value = parseInt(inputNasobic.value) + 1;
        kontajner.querySelectorAll('.polozka-riadok').forEach(riadok => {
            const inputMnozstvo = riadok.querySelector('.polozka-mnozstvo');
            const zaklad = parseFloat(riadok.dataset.zakladneMnozstvo) || 0;
            const aktualne = parseFloat(inputMnozstvo.value) || 0;
            // Prihodí normu k aktuálnemu stavu (zachováva manuálne rezervy)
            inputMnozstvo.value = Number((aktualne + zaklad).toFixed(2)); 
        });
        prepocitajSumy();
        ulozRozpracovanuPonuku();
    });

    kontajner.querySelector('.balik-minus').addEventListener('click', () => {
        const nasobic = parseInt(inputNasobic.value);
        if (nasobic > 1) {
            inputNasobic.value = nasobic - 1;
            kontajner.querySelectorAll('.polozka-riadok').forEach(riadok => {
                const inputMnozstvo = riadok.querySelector('.polozka-mnozstvo');
                const zaklad = parseFloat(riadok.dataset.zakladneMnozstvo) || 0;
                const aktualne = parseFloat(inputMnozstvo.value) || 0;
                let nove = aktualne - zaklad;
                if (nove < 0) nove = 0; // Brzda, aby sme nešli do mínusu
                inputMnozstvo.value = Number(nove.toFixed(2));
            });
            prepocitajSumy();
            ulozRozpracovanuPonuku();
        }
    });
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
    // Reakcia na manuálne prepísanie
    div.querySelectorAll('input, select').forEach(input => {
        input.addEventListener('input', prepocitajSumy);
    });
    
    // Zmazanie riadku
    div.querySelector('.zmazat-riadok-btn').addEventListener('click', () => {
        div.remove();
        prepocitajSumy();
        ulozRozpracovanuPonuku();
    });

    // --- OCHRANA CENY (ZAMKNUTIE / ODOMKNUTIE) ---
    const cenaInput = div.querySelector('.polozka-cena');
    if (cenaInput) {
        // Použijeme priamo DOM vlastnosť miesto HTML atribútu
        cenaInput.readOnly = true; 
        let casOdomknutia = 0;
        
        cenaInput.addEventListener('click', () => {
            if (cenaInput.readOnly) {
                if (confirm('Chceš manuálne upraviť jednotkovú cenu tejto položky?')) {
                    // Oddelíme odomknutie od samotného kliku, aby prehliadač neblokoval klávesnicu
                    setTimeout(() => {
                        cenaInput.readOnly = false;
                        cenaInput.style.backgroundColor = '#2d2d2d';
                        cenaInput.style.color = '#ffffff';
                        cenaInput.style.borderColor = '#facc15';
                        cenaInput.focus();
                        cenaInput.select();
                        casOdomknutia = Date.now();
                    }, 50);
                }
            }
        });
        
        cenaInput.addEventListener('blur', () => {
            // Ak ubehlo menej ako 200ms od odomknutia, ignorujeme tento blur 
            // (ochrana proti falošnému poplachu z prehliadača po zatvorení okna)
            if (Date.now() - casOdomknutia < 200) {
                cenaInput.focus(); 
                return;
            }
            cenaInput.readOnly = true;
            cenaInput.style.backgroundColor = '#1e1e1e';
            cenaInput.style.color = '#9ca3af';
            cenaInput.style.borderColor = '#4b5563';
        });
    }
    // ---------------------------------------------
    
    // --- LOGIKA PRE TLAČIDLÁ + a - ---
    const mnozInput = div.querySelector('.polozka-mnozstvo');
    const minusBtn = div.querySelector('.mnoz-minus');
    const plusBtn = div.querySelector('.mnoz-plus');

    if (mnozInput && minusBtn && plusBtn) {
        minusBtn.addEventListener('click', () => {
            let aktualne = parseFloat(mnozInput.value) || 0;
            if (aktualne > 1) { // Nedovolíme ísť do nuly alebo mínusu
                mnozInput.value = aktualne - 1;
                prepocitajSumy();
                ulozRozpracovanuPonuku();
            }
        });

        plusBtn.addEventListener('click', () => {
            let aktualne = parseFloat(mnozInput.value) || 0;
            mnozInput.value = aktualne + 1;
            prepocitajSumy();
            ulozRozpracovanuPonuku();
        });
    }
    // --------------------------------------
    
    // Našepkávač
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
                        pridajBalikNaPlochu(polozka.nazov, polozka.polozky);
                        riadok.remove(); // Zmaže ten prázdny riadok, z ktorého si vyhľadával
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
    
    // Zrátame hrubé sumy podľa kategórií
    document.querySelectorAll('.polozka-riadok').forEach(riadok => {
        const kategoria = riadok.dataset.kategoria || 'material';
        const mnoz = parseFloat(riadok.querySelector('.polozka-mnozstvo').value) || 0;
        const cena = parseFloat(riadok.querySelector('.polozka-cena').value) || 0;
        
        if(hrubeSumy[kategoria] !== undefined) {
            hrubeSumy[kategoria] += (mnoz * cena);
        }
    });

    // Zistíme zľavy
    let zlavyPerc = { zariadenie: 0, material: 0, praca: 0, globalna: 0 };
    document.querySelectorAll('.zlava-riadok').forEach(riadok => {
        const typ = riadok.querySelector('.zlava-typ').value;
        const hodnota = parseFloat(riadok.querySelector('.zlava-hodnota').value) || 0;
        if(typ && hodnota > 0) zlavyPerc[typ] += hodnota;
    });

    const platcaDPH = document.getElementById('som-platca-dph').checked;
    const sadzbaDPH = 0.23;

    let kategHtml = '';
    let zakladPredGlobalnou = 0;
    const nazvyKategorii = { zariadenie: 'Zariadenia', material: 'Inštalačný materiál', praca: 'Práca a Služby' };

    // Vykreslenie pre každú kategóriu zvlášť
    ['zariadenie', 'material', 'praca'].forEach(kat => {
        let medzisucet = hrubeSumy[kat];
        if (medzisucet > 0) {
            let zlavaSuma = medzisucet * (zlavyPerc[kat] / 100);
            let poZlave = medzisucet - zlavaSuma;
            let dphSuma = platcaDPH ? poZlave * sadzbaDPH : 0;
            let sDphSuma = poZlave + dphSuma;

            zakladPredGlobalnou += poZlave;

            kategHtml += `<div style="background: #2d2d2d; border: 1px solid #4b5563; border-radius: 6px; padding: 12px; margin-bottom: 12px;">`;
            kategHtml += `<strong style="display: block; margin-bottom: 8px; color: #facc15; font-size: 16px; text-transform: uppercase; letter-spacing: 0.5px;">${nazvyKategorii[kat]}</strong>`;
            
            if (zlavaSuma > 0) {
                kategHtml += `<div style="display: flex; justify-content: space-between; font-size: 13px; color: #9ca3af; margin-bottom: 3px;"><span>Pôvodná cena:</span><span>${medzisucet.toFixed(2)} €</span></div>`;
                kategHtml += `<div style="display: flex; justify-content: space-between; font-size: 13px; color: #ef4444; margin-bottom: 8px;"><span>Zľava (${zlavyPerc[kat]}%):</span><span>-${zlavaSuma.toFixed(2)} €</span></div>`;
            }
            
            if (platcaDPH) {
                kategHtml += `<div style="display: flex; justify-content: space-between; font-size: 14px; color: #d1d5db; margin-bottom: 3px;"><span>Cena bez DPH:</span><span>${poZlave.toFixed(2)} €</span></div>`;
                kategHtml += `<div style="display: flex; justify-content: space-between; font-size: 14px; color: #9ca3af; margin-bottom: 8px;"><span>DPH (23%):</span><span>${dphSuma.toFixed(2)} €</span></div>`;
                kategHtml += `<div style="display: flex; justify-content: space-between; font-size: 16px; color: #ffffff; font-weight: bold; padding-top: 8px; border-top: 1px solid #4b5563;"><span>Spolu s DPH:</span><span>${sDphSuma.toFixed(2)} €</span></div>`;
            } else {
                kategHtml += `<div style="display: flex; justify-content: space-between; font-size: 16px; color: #ffffff; font-weight: bold; padding-top: 8px; border-top: 1px solid #4b5563;"><span>Cena spolu:</span><span>${poZlave.toFixed(2)} €</span></div>`;
            }
            kategHtml += `</div>`;
        }
    });

    document.getElementById('rekapitulacia-kategorie').innerHTML = kategHtml || '<div style="text-align: center; color: #6b7280; font-size: 14px;">Zatiaľ neboli pridané žiadne položky.</div>';

    // Globálna matematika
    let zakladBezDPH = zakladPredGlobalnou;
    let globalZlavaHtml = '';
    
    if (zlavyPerc.globalna > 0 && zakladPredGlobalnou > 0) {
        let globalZlavaSuma = zakladPredGlobalnou * (zlavyPerc.globalna / 100);
        zakladBezDPH -= globalZlavaSuma;
        globalZlavaHtml = `<div style="display: flex; justify-content: space-between; color: #dc2626; font-size: 14px;"><span>Globálna zľava z celku (${zlavyPerc.globalna}%):</span><span>-${globalZlavaSuma.toFixed(2)} €</span></div>`;
    }
    document.getElementById('zobrazenie-aplikovanych-zliav-global').innerHTML = globalZlavaHtml;

    let sumaDPH = 0;
    let konecnaSuma = zakladBezDPH;

    if (platcaDPH) {
        sumaDPH = zakladBezDPH * sadzbaDPH;
        konecnaSuma = zakladBezDPH + sumaDPH;
        document.getElementById('zobrazenie-zaklad-bez-dph').style.display = 'flex';
        document.getElementById('zobrazenie-dph').style.display = 'flex';
    } else {
        document.getElementById('zobrazenie-zaklad-bez-dph').style.display = 'none';
        document.getElementById('zobrazenie-dph').style.display = 'none';
    }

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
            <option value="m³" ${mj==='m³'?'selected':''}>m³</option>
            <option value="kg" ${mj==='kg'?'selected':''}>kg</option>
            <option value="km" ${mj==='km'?'selected':''}>km</option>
            <option value="hod" ${mj==='hod'?'selected':''}>hod</option>
            <option value="set" ${mj==='set'?'selected':''}>set</option>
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
                <div style="display: flex; gap: 5px;">
                    <button class="btn-secondary btn-small" onclick="duplikujKatalog(${povodnyIndex})" title="Duplikovať">📄</button>
                    <button class="btn-secondary btn-small" onclick="upravKatalog(${povodnyIndex})" title="Upraviť">✏️</button>
                    <button class="btn-danger btn-small" onclick="zmazZKatalogu(${povodnyIndex})" title="Zmazať">X</button>
                </div>
            `;
        } else {
            let ikona = polozka.kategoria === 'zariadenie' ? '⚙️' : polozka.kategoria === 'material' ? '🧱' : '🔧';
            div.innerHTML = `
                <div><strong>${ikona} ${polozka.nazov}</strong><br><small>${polozka.cena.toFixed(2)} € / ${polozka.mj || 'ks'}</small></div>
                <div style="display: flex; gap: 5px;">
                    <button class="btn-secondary btn-small" onclick="duplikujKatalog(${povodnyIndex})" title="Duplikovať">📄</button>
                    <button class="btn-secondary btn-small" onclick="upravKatalog(${povodnyIndex})" title="Upraviť">✏️</button>
                    <button class="btn-danger btn-small" onclick="zmazZKatalogu(${povodnyIndex})" title="Zmazať">X</button>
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
        p.polozky.forEach(pol => pridajRiadokDoBalika(pol.kategoria, pol.nazov, pol.mnozstvo, pol.mj, pol.cena));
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

function duplikujKatalog(index) {
    // 1. Zavoláme existujúcu funkciu na úpravu (tá nám pohodlne vyplní celý formulár dátami)
    upravKatalog(index);
    
    // 2. Trik: Okamžite zmažeme "ID úpravy". Tým pádom si apka pri ukladaní 
    // bude myslieť, že ide o úplne novú položku a neprepíše ti ten pôvodný originál.
    document.getElementById('katalog-uprava-id').value = "";
    
    // 3. Upravíme nadpis, aby si vedel, že robíš kópiu
    const p = katalog[index];
    if (p.typ === 'balik') {
        document.getElementById('katalog-form-nadpis').innerText = 'Pridať kópiu balíčka';
    } else {
        document.getElementById('katalog-form-nadpis').innerText = 'Pridať kópiu položky';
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

    // Posun počítadla v archíve
    let profil = JSON.parse(localStorage.getItem('easycena_profil')) || {};
    let sablona = profil.sablonaCisla || 'CP-{ROK}-{CISLO}';
    let aktualnyRok = new Date().getFullYear();
    let pocitadlo = JSON.parse(localStorage.getItem('pocitadloPonuk')) || { rok: aktualnyRok, pocet: 0 };
    
    if (pocitadlo.rok !== aktualnyRok) {
        pocitadlo.rok = aktualnyRok;
        pocitadlo.pocet = 0;
    }
    
    let ocakavaneCislo = sablona.replace('{ROK}', aktualnyRok).replace('{CISLO}', (pocitadlo.pocet + 1).toString().padStart(3, '0'));
    if (data.cislo === ocakavaneCislo) {
        pocitadlo.pocet += 1;
        localStorage.setItem('pocitadloPonuk', JSON.stringify(pocitadlo));
    }
    
    alert('Uložené v archíve.');
});

function vykresliArchiv() {
    const zoznam = document.getElementById('zoznam-archivu');
    zoznam.innerHTML = '';
    archiv.forEach(ponuka => {
        const div = document.createElement('div');
        div.style.borderBottom = "1px solid #333333"; // Tmavšia deliaca čiara pre dark mode
        div.style.padding = "15px 0";
        div.innerHTML = `
            <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                <strong style="color:#facc15;">${ponuka.cislo || 'Bez-čísla'}</strong>
                <strong style="color:#ffffff;">${ponuka.sumaZobrazena} €</strong>
            </div>
            <div style="margin-bottom:10px; color:#ffffff; font-size:15px;">
                ${ponuka.meno || 'Neznámy zákazník'} <span style="color:#9ca3af; font-size:13px;">(${ponuka.datum})</span>
            </div>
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
    document.getElementById('katalog-cena').placeholder = this.checked ? 'Cena bez DPH (€)' : 'Cena (€)';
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
        email: document.getElementById('moj-email').value,
        sablonaCisla: document.getElementById('profil-sablona-cisla').value || 'CP-{ROK}-{CISLO}'
    };
    localStorage.setItem('easycena_profil', JSON.stringify(profil));
    
    let noveCislo = parseInt(document.getElementById('profil-pocitadlo').value) || 1;
    let aktualnyRok = new Date().getFullYear();
    let pocitadlo = JSON.parse(localStorage.getItem('pocitadloPonuk')) || { rok: aktualnyRok, pocet: 0 };
    
    pocitadlo.pocet = noveCislo - 1; 
    localStorage.setItem('pocitadloPonuk', JSON.stringify(pocitadlo));
    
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
        document.getElementById('katalog-cena').placeholder = profil.dph ? 'Cena bez DPH (€)' : 'Cena (€)';
        document.getElementById('moj-telefon').value = profil.telefon || '';
        document.getElementById('moj-email').value = profil.email || '';
        document.getElementById('profil-sablona-cisla').value = profil.sablonaCisla || 'CP-{ROK}-{CISLO}';
    }
    
    let aktualnyRok = new Date().getFullYear();
    let pocitadlo = JSON.parse(localStorage.getItem('pocitadloPonuk')) || { rok: aktualnyRok, pocet: 0 };
    document.getElementById('profil-pocitadlo').value = pocitadlo.pocet + 1;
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
// NAHRÁVANIE A SPRÁVA LOGA
// ==========================================
function vykresliNahladLoga() {
    const logoBase64 = localStorage.getItem('easycena_logo');
    const box = document.getElementById('logo-nahlad-box');
    const img = document.getElementById('logo-preview');
    
    if (logoBase64) {
        img.src = logoBase64;
        box.style.display = 'flex';
    } else {
        box.style.display = 'none';
        document.getElementById('nahrat-logo').value = '';
    }
}

document.getElementById('nahrat-logo').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
        const vyslednyBase64 = event.target.result;
        localStorage.setItem('easycena_logo', vyslednyBase64);
        vykresliNahladLoga();
        alert('Logo bolo úspešne nahraté.');
    };
    reader.readAsDataURL(file);
});

document.getElementById('zmazat-logo-btn').addEventListener('click', () => {
    if(confirm('Naozaj chceš odstrániť logo?')) {
        localStorage.removeItem('easycena_logo');
        vykresliNahladLoga();
    }
});

document.addEventListener('DOMContentLoaded', vykresliNahladLoga);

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
    
    let ulozeneLogo = localStorage.getItem('easycena_logo');
    
    if (ulozeneLogo) {
        // 1. Najprv zistíme skutočné rozmery obrázka, aby sa nedeformoval
        const imgProps = await new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve({ w: img.width, h: img.height });
            img.src = ulozeneLogo;
        });

        // 2. Vypočítame správny pomer strán (max. šírka 50, max. výška 18)
        const maxSirka = 50;
        const maxVyska = 18;
        const pomer = Math.min(maxSirka / imgProps.w, maxVyska / imgProps.h);
        const vyslednaSirka = imgProps.w * pomer;
        const vyslednaVyska = imgProps.h * pomer;

        // 3. Vykreslíme logo bez deformácie
        doc.addImage(ulozeneLogo, 'PNG', 20, 10, vyslednaSirka, vyslednaVyska);
        
        // Nadpis dáme elegantne doprava
        doc.setFontSize(22);
        doc.setTextColor(0, 86, 179);
        doc.text('CENOVÁ PONUKA', 190, 18, { align: "right" });
        if(cislo) { 
            doc.setFontSize(13); 
            doc.setTextColor(120, 120, 120); 
            doc.text(cislo, 190, 25, { align: "right" }); 
        }
        y = 40; // Posunieme text nižšie, aby neprekrýval logo
    } else {
        // Ak logo nie je, dáme nadpis na stred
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
    let datumPlatnostiText = "";
        const zadanyDatum = document.getElementById('platnost-do') ? document.getElementById('platnost-do').value : '';
        if (zadanyDatum) {
            const d = new Date(zadanyDatum);
            datumPlatnostiText = d.toLocaleDateString('sk-SK');
        } else {
            const platnost = new Date(); 
            platnost.setDate(platnost.getDate() + 30);
            datumPlatnostiText = platnost.toLocaleDateString('sk-SK');
        }
        doc.text('Platnosť ponuky do: ' + datumPlatnostiText, 120, y);
    y += 15;
    doc.setTextColor(0, 0, 0);

    function vykresliBlok(nadpis, hlKategoria, zlavaKat) {
        let platneRiadky = [];
        let sumaBloku = 0;
        
        document.querySelectorAll('.polozka-riadok').forEach(r => {
            const kategoria = r.dataset.kategoria || 'material';
            if (kategoria === hlKategoria) {
                const nazov = r.querySelector('.polozka-nazov').value.trim();
                const mnoz = parseFloat(r.querySelector('.polozka-mnozstvo').value) || 0;
                const mj = r.dataset.mj || 'ks';
                const cena = parseFloat(r.querySelector('.polozka-cena').value) || 0;
                
                if(nazov && mnoz > 0) {
                    // Skontrolujeme, či položka s rovnakým názvom a cenou už v bloku je
                    let existujuca = platneRiadky.find(p => p.nazov === nazov && p.cena === cena && p.mj === mj);
                    
                    if (existujuca) {
                        // Ak existuje, len pripočítame množstvo a peniaze
                        existujuca.mnoz += mnoz;
                        existujuca.spolu += (mnoz * cena);
                    } else {
                        // Ak neexistuje, vytvoríme pre ňu nový riadok
                        platneRiadky.push({nazov, mnoz, mj, cena, spolu: mnoz * cena});
                    }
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
        
        // --- PRIDANÁ VÝRAZNÁ DELIACA ČIARA PRE ZHRNUTIE ---
        y += 2;
        doc.setDrawColor(0, 86, 179); // Naša firemná modrá
        doc.setLineWidth(0.2); // Tenučká hrúbka, presne ako horná čiara kategórie
        doc.line(115, y-4, 190, y-4); // Správna dĺžka – pekne zľava prekryje celé texty aj sumy
        doc.setDrawColor(0, 0, 0); // Vrátenie farby na čiernu, aby texty neboli modré
        // --------------------------------------------------

        if (zlavaKat > 0) {
            const hodnotaZlavy = sumaBloku * (zlavaKat / 100);
            doc.setTextColor(220, 38, 38);
            doc.text(`Zľava ${zlavaKat}%:`, 150, y, { align: "right" });
            doc.text(`-${hodnotaZlavy.toFixed(2)} €`, 188, y, { align: "right" });
            y += 6;
            sumaBloku -= hodnotaZlavy;
            doc.setTextColor(0, 0, 0);
        }
        
        const platca = document.getElementById('som-platca-dph').checked;

        if (platca) {
            doc.setFontSize(10);
            doc.setTextColor(120, 120, 120);
            doc.text(`Cena bez DPH:`, 150, y, { align: "right" });
            doc.text(`${sumaBloku.toFixed(2)} €`, 188, y, { align: "right" });
            y += 6;

            const dphKategorie = sumaBloku * 0.23;
            doc.text(`DPH (23%):`, 150, y, { align: "right" });
            doc.text(`${dphKategorie.toFixed(2)} €`, 188, y, { align: "right" });
            y += 6;

            const spoluSDph = sumaBloku + dphKategorie;
            doc.setFontSize(11);
            doc.setTextColor(0, 0, 0);
            doc.text(`Spolu s DPH:`, 150, y, { align: "right" });
            doc.text(`${spoluSDph.toFixed(2)} €`, 188, y, { align: "right" });
        } else {
            doc.setFontSize(11);
            doc.setTextColor(50, 50, 50);
            doc.text(`Cena spolu:`, 150, y, { align: "right" });
            doc.text(`${sumaBloku.toFixed(2)} €`, 188, y, { align: "right" });
        }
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
    
    y += 15; // Posun nižšie pod celkovú sumu
        
    const vlastnaPoznamka = document.getElementById('ponuka-poznamka') ? document.getElementById('ponuka-poznamka').value.trim() : '';
    if (vlastnaPoznamka !== "") {
        // Kontrola konca strany pred písaním poznámky
        if(y > 260) { doc.addPage(); y = 20; }
            
        doc.setFontSize(10);
        doc.setTextColor(0, 0, 0);
        doc.text("Poznámka k ponuke:", 20, y);
        y += 5;
        doc.setFontSize(10);
        doc.setTextColor(80, 80, 80);
            
        // doc.splitTextToSize zabezpečí, že ak napíšeš dlhý riadok, automaticky ho zalomí
        const rozdelenyText = doc.splitTextToSize(vlastnaPoznamka, 170);
        doc.text(rozdelenyText, 20, y);
            
        y += (rozdelenyText.length * 5) + 5; // Posun kurzora podľa toho, koľko riadkov zabrala poznámka
    }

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