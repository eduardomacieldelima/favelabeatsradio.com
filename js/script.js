console.log("SCRIPT INICIADO", Date.now());
console.log("SCRIPT CARREGADO");                                                                           
const player = document.getElementById("player");

// =========================================================
// AUTENTICAÇÃO DA SESSÃO DO NAVEGADOR
// =========================================================

async function ensureAuthSession(){

    if(IS_LOCAL_TEST){
        return true;
    }

    const requestSession = async () => {

        try{

            const response = await fetch("/auth/session", {
                method: "GET",
                credentials: "same-origin",
                cache: "no-store"
            });

            return response.ok;

        }catch(error){

            console.error(
                "[AUTH] falha ao validar sessão",
                error
            );

            return false;
        }
    };

    if(navigator.locks){

        try{

            return await navigator.locks.request(
                "fbauth-session",
                requestSession
            );

        }catch(error){

            console.error(
                "[AUTH] falha no controle de sessão",
                error
            );

            return false;
        }
    }

    return requestSession();
}
                                                                                                           
const IS_LOCAL_TEST =
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1";

const volumeSlider =
    document.getElementById("volumeSlider");

const volumeValue = document.getElementById("volumeValue");

player.volume = 1;

volumeSlider.addEventListener("input", () => {

    const sliderValue =
        volumeSlider.value / 100;

    const volume =
        Math.pow(sliderValue, 2);

    player.volume = volume;

    volumeValue.innerText =
        volumeSlider.value + "%";

    volumeSlider.style.background =
        `linear-gradient(to right, #9DFF00 ${volumeSlider.value}%, #33333300 ${volumeSlider.value}%)`;

});

// =========================================================
// CONFIGURAÇÃO DA METADATA
// =========================================================

let currentStream = "";
let pausedStream = "";
let manualStop = false;
let streamPlaying = false;
let lastTitle = "";
let metadataBusy = false;
let metadataFails = 0;

// =========================================================
// PROGRAMAÇÃO DE PREFIXOS
// =========================================================

const prefixSchedule = {

    weekdays: [
        { time: "06:00", text: "NO AR" },
        { time: "12:00", text: "NO AR" },
        { time: "18:00", text: "NO AR" }
    ],

    weekends: [
        { time: "06:00", text: "NO AR" },
        { time: "12:00", text: "NO AR" },
        { time: "18:00", text: "NO AR" }
    ],

    default: "NO AR"

};

// =========================================================
// PROGRAMAÇÃO DE SLOGANS
// =========================================================


const sloganSchedule = {

    weekdays: [

        // MANHÃ — IDENTIDADE, MARRA E PERTENCIMENTO
        { time: "06:00", text: "Enquanto Uns Acordam, Nós Já Estamos no Comando!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "08:00", text: "Respeita! Aqui Só Toca Pesadão!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "10:00", text: "Sem Freio, Sem Limite, Só Pedrada no Alto-Falante!                                                           https://radiofavelabeats.com.br                                                           " },

        // TARDE — AUTORIDADE, SUPERIORIDADE E INDEPENDÊNCIA
        { time: "12:00", text: "FAVELA BEATS - O Melhor do Rap. O Resto É Conversa!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "14:00", text: "Tem Quem Toca Rap. Aqui a Gente Representa!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "16:00", text: "Aqui Nóis não Segue Tendência. Nóis Faz a História!                                                           https://radiofavelabeats.com.br                                                           " },

        // FINAL DE TARDE — GUETO, BATIDÃO E PERSONALIDADE
        { time: "18:00", text: "A Quebrada Tem Voz. E Aqui Ela Tem Volume!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "19:00", text: "A Rádio Que Não Paga Comédia!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "20:00", text: "Achou? É Essa! A Rádio!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "21:00", text: "Aqui Não Tem Concorrência. Tem Referência!                                                           https://radiofavelabeats.com.br                                                           " },

        // NOITE — OUTRA FREQUÊNCIA, A MESMA RESPONSABILIDADE
        { time: "22:00", text: "O Ritmo Muda. A Qualidade Continua!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "23:00", text: "A Madrugada Tem Seu Ritmo... Deixa o R&B Te Envolver!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "00:00", text: "Dos Clássicos às Novidades, Só Pedrada Sonora!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "01:00", text: "O Ritmo Muda, Mas a Qualidade Não!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "02:00", text: "As Pérolas do Hip-Hop Também Têm Seu Lugar Aqui!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "03:00", text: "Os Clássicos Que Você procura Só Encontra Aqui!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "04:00", text: "O Melhor do R&B Tá Aqui!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "05:00", text: "O Bom Gosto Não Tem Hora Pra Acabar!                                                           https://radiofavelabeats.com.br                                                           " }

    ],

    weekends: [

        // FIM DE SEMANA — IDENTIDADE E BATIDÃO
        { time: "08:00", text: "O Som da Quebrada é Aqui!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "14:00", text: "A Rádio Que Representa!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "20:00", text: "FAVELA BEATS A Trilha Sonora das Quebradas!                                                           https://radiofavelabeats.com.br                                                           " },

        // FIM DE SEMANA — OUTRA FREQUÊNCIA
        { time: "22:00", text: "O Ritmo Muda. A Qualidade Continua!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "00:00", text: "O Lugar de Música de Responsa. Vai Segurando Mais Essa!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "02:00", text: "Música Boa Não Tem Horário. FAVELA BEATS O Lugar da Musica Boa!                                                           https://radiofavelabeats.com.br                                                           " },
        { time: "04:00", text: "A Trilha Sonora da Madrugada É Com Nós!                                                           https://radiofavelabeats.com.br                                                           " }

    ],

    default: "A Rádio Pra Quem Gosta de RAP!                                                           https://radiofavelabeats.com.br                                                           "

};


// =========================================================
// SELEÇÃO DE MENSAGENS POR DIA E HORÁRIO
// =========================================================

function getScheduledMessage(
    schedule,
    referenceDate = new Date()
){

    const parts = new Intl.DateTimeFormat(
        "en-US",
        {
            timeZone: "America/Sao_Paulo",
            weekday: "short",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23"
        }
    ).formatToParts(referenceDate);

    const values = {};

    parts.forEach(part => {
        values[part.type] = part.value;
    });

    const days = {
        Sun: 0,
        Mon: 1,
        Tue: 2,
        Wed: 3,
        Thu: 4,
        Fri: 5,
        Sat: 6
    };

    const day = days[values.weekday];

    const currentMinutes =
        Number(values.hour) * 60 +
        Number(values.minute);

    const daySchedule =
        day >= 1 && day <= 5
            ? schedule.weekdays
            : schedule.weekends;

    const validMessages = daySchedule
        .filter(message => {

            const [hours, minutes] =
                message.time.split(":").map(Number);

            return (
                hours * 60 + minutes <= currentMinutes
            );

        })
        .sort((a, b) => {

            const [hoursA, minutesA] =
                a.time.split(":").map(Number);

            const [hoursB, minutesB] =
                b.time.split(":").map(Number);

            return (
                (hoursB * 60 + minutesB) -
                (hoursA * 60 + minutesA)
            );

        });

    return validMessages.length > 0
        ? validMessages[0].text
        : schedule.default;

}

// =========================================================
// ATUALIZAÇÃO PROGRAMADA DA METADATA
// =========================================================

function updateScheduledMessages(){

    if(musicDragging || musicInertiaFrame !== null){
        return;
    }

    const prefixElements =
        document.querySelectorAll(".music-prefix");

    const sloganElements =
        document.querySelectorAll(".music-slogan");

    if(
        prefixElements.length === 0 ||
        sloganElements.length === 0
    ){
        return;
    }

    const currentPrefix =
        getScheduledMessage(prefixSchedule);

    const currentSlogan =
        getScheduledMessage(sloganSchedule);

    let changed = false;

    prefixElements.forEach(element => {

        if(element.textContent !== currentPrefix){

            element.textContent = currentPrefix;

            changed = true;
        }

    });

    sloganElements.forEach(element => {

        if(element.textContent !== currentSlogan){

            element.textContent = currentSlogan;

            changed = true;
        }

    });

    if(changed){

        checkMusicScroll();
    }

}

let reconnectTimer = null;
let reconnectAttempts = 0;
let serviceWorkerReady = Promise.resolve(false);

let reconnectInProgress = false;
let reconnectPending = false;

let streamRetryTimer = null;
let streamOperationId = 0;

// =========================================================
// MEDIA SESSION — CONTROLES DE MÍDIA DO ANDROID / CHROME
// =========================================================

function updateMediaSession(){

    if(!("mediaSession" in navigator)){
        console.log(
            "[MEDIA SESSION] API não disponível"
        );
        return;
    }

    navigator.mediaSession.metadata =
        new MediaMetadata({

            title: "Favela Beats Radio",

            artist: "Rádio Favela Beats",

            album: "A Rádio pra quem gosta de RAP"

        });

    console.log(
        "[MEDIA SESSION] metadata registrada"
    );
}

function waitForServiceWorkerController(){

    if(navigator.serviceWorker.controller){
        return Promise.resolve(true);
    }

    return new Promise(resolve => {

        const timeout =
            setTimeout(() => {
                resolve(Boolean(navigator.serviceWorker.controller));
            }, 3000);

        navigator.serviceWorker.addEventListener(
            "controllerchange",
            () => {
                clearTimeout(timeout);
                resolve(true);
            },
            {once:true}
        );
    });
}

if("serviceWorker" in navigator){

    serviceWorkerReady = navigator.serviceWorker
        .register("/sw.js?v=20260727-01", {
            updateViaCache:"none"
        })
        .then(registration => {

            registration.update();

            if(registration.waiting){
                registration.waiting.postMessage({
                    type:"SKIP_WAITING"
                });
            }

            return navigator.serviceWorker.ready;
        })
        .then(waitForServiceWorkerController)
        .catch(() => false);
}

function stopStream(){

    console.log("[STOP STREAM]");

    manualStop = true;

    streamOperationId++;

    clearTimeout(reconnectTimer);
    clearTimeout(streamRetryTimer);
    reconnectPending = false;

    reconnectTimer = null;
    streamRetryTimer = null;

    player.pause();

    player.removeAttribute("src");
    player.src = "";
    player.load();

    currentStream = "";
    pausedStream = "";

    document.querySelectorAll(".stream-btn")
        .forEach(btn =>
            btn.classList.remove("active"));
}



async function setStream(button, url){

    console.log("[SETSTREAM]", url);

    manualStop = false;

    if(currentStream === url){
        stopStream();
        return;
    }

    streamOperationId++;

    const operationId = streamOperationId;

    clearTimeout(reconnectTimer);
    clearTimeout(streamRetryTimer);

    reconnectTimer = null;
    streamRetryTimer = null;

    document.querySelectorAll(".stream-btn")
        .forEach(btn => btn.classList.remove("active"));

    button.classList.add("active");

    currentStream = url;
    pausedStream = "";

    updateMediaSession();

    try {

        player.pause();
        player.src = "";
        player.load();

        await new Promise(resolve => setTimeout(resolve, 100));

        if(operationId !== streamOperationId || manualStop){
            return;
        }

        // Valida a sessão antes de iniciar o áudio
        const authReady = await ensureAuthSession();

        if(!authReady){
            throw new Error("[AUTH] sessão indisponível");
        }

        if(operationId !== streamOperationId || manualStop){
            return;
        }

        player.src =
            url + "?t=" + Date.now();

        player.load();

        const playPromise = player.play();

        if(playPromise !== undefined){
            await playPromise;
        }

    } catch(err) {

        if(operationId !== streamOperationId || manualStop){
            return;
        }

        console.error("[SETSTREAM] falha:", err);

        streamRetryTimer = setTimeout(async () => {

            streamRetryTimer = null;

            if(operationId !== streamOperationId || manualStop){
                return;
            }

            // Valida novamente antes da tentativa de recuperação
            const authReady = await ensureAuthSession();

            if(!authReady){
                console.error("[AUTH] sessão indisponível na tentativa de recuperação");
                scheduleReconnect("auth");
                return;
            }

            if(operationId !== streamOperationId || manualStop){
                return;
            }

            player.src =
                url + "?t=" + Date.now();

            player.load();

            player.play().catch(error => {
                console.error("[SETSTREAM] recuperação falhou:", error);
            });

        }, 300);
    }
}



player.addEventListener("pause", () => {

    if(player.ended){
        return;
    }

    if(reconnectInProgress){
        return;
    }

    // evita salvar pause causado por erro
    if(player.networkState === 3){
        return;
    }

    if(currentStream){

        pausedStream = currentStream;
    }
});


player.addEventListener("play", () => {

    if(currentStream){
        return;
    }

    if(!pausedStream){
        return;
    }

    const activeBtn =
        document.querySelector(".stream-btn.active");

    if(activeBtn){

        setStream(activeBtn, pausedStream);
    }
});

async function shareRadio(){

    const url = window.location.href;

    if(navigator.share){

        try{

            await navigator.share({

                title:'Favela Beats Radio',
                text:'Escute agora 🎧',
                url:url

            });

            return;

        }catch(e){}
    }

    window.open(
        "https://wa.me/?text=" +
        encodeURIComponent(url)
    );
}


function checkMusicScroll(){

    const text =
        document.querySelector(".music-track");

    const windowBox =
        document.querySelector(".music-window");

    if(!text || !windowBox){
        return;
    }

    const currentPosition =
        getMusicPositionX(text);

    text.classList.remove("scrolling");

    text.style.removeProperty("transform");

    const distance =
        text.scrollWidth / 2;

    if(distance > 0){

        const normalizedPosition =
            normalizeMusicPosition(
                currentPosition,
                text
            );

        const startPosition =
            musicScrollDirection > 0
                ? normalizedPosition - distance
                : normalizedPosition;

        const endPosition =
            musicScrollDirection > 0
                ? normalizedPosition
                : normalizedPosition - distance;

        text.style.setProperty(
            "--scroll-distance",
            distance + "px"
        );

        text.style.setProperty(
            "--scroll-start",
            startPosition + "px"
        );

        text.style.setProperty(
            "--scroll-end",
            endPosition + "px"
        );

        text.classList.add("scrolling");

    }else{

        text.style.removeProperty(
            "--scroll-distance"
        );

        text.style.removeProperty(
            "--scroll-start"
        );

        text.style.removeProperty(
            "--scroll-end"
        );

    }
}

// =========================================================
// CONTROLE MANUAL DA METADATA — R4
// =========================================================

let musicDragging = false;
let musicDragStartX = 0;
let musicStartPositionX = 0;

let musicLastPointerX = 0;
let musicScrollDirection = -1;

let musicDragSamples = [];
let musicDragVelocity = 0;

let musicInertiaFrame = null;
let musicDragEndTimeout = null;


function getMusicPositionX(track){

    const transform =
        getComputedStyle(track).transform;

    if(!transform || transform === "none"){
        return 0;
    }

    return new DOMMatrix(transform).m41;
}

function normalizeMusicPosition(position, track){

    const loopDistance =
        track.scrollWidth / 2;

    if(loopDistance <= 0){
        return 0;
    }

    while(position > 0){
        position -= loopDistance;
    }

    while(position < -loopDistance){
        position += loopDistance;
    }

    return position;
}

function startMusicDrag(event){

    const windowBox =
        event.target.closest(".music-window");

    if(!windowBox){
        return;
    }

    const track =
        windowBox.querySelector(".music-track");

    if(!track){
        return;
    }

    if(musicInertiaFrame !== null){

        cancelAnimationFrame(musicInertiaFrame);

        musicInertiaFrame = null;

    }

    if(musicDragEndTimeout !== null){

        clearTimeout(musicDragEndTimeout);

        musicDragEndTimeout = null;

    }
    musicDragging = true;

    musicDragStartX =
        event.touches
            ? event.touches[0].clientX
            : event.clientX;

    musicLastPointerX = musicDragStartX;

    musicDragSamples = [{
        x: musicDragStartX,
        time: performance.now()
    }];

    musicDragVelocity = 0;
    musicStartPositionX =
        getMusicPositionX(track);

    track.classList.remove("scrolling");

    track.style.transform =
        `translateX(${musicStartPositionX}px)`;

    windowBox.classList.add(
        "manual-dragging"
    );

    event.preventDefault();
}

function moveMusicDrag(event){

    if(!musicDragging){
        return;
    }

    const windowBox =
        document.querySelector(".music-window");

    if(!windowBox){
        return;
    }

    const track =
        windowBox.querySelector(".music-track");

    if(!track){
        return;
    }

    const currentX =
        event.touches
            ? event.touches[0].clientX
            : event.clientX;

    const pointerDeltaX =
        currentX - musicLastPointerX;

    if(pointerDeltaX !== 0){

        musicScrollDirection =
            pointerDeltaX > 0 ? 1 : -1;

        musicLastPointerX = currentX;

    }

    const deltaX =
        currentX - musicDragStartX;

    const currentTime = performance.now();

    musicDragSamples.push({
        x: currentX,
        time: currentTime
    });

    musicDragSamples =
        musicDragSamples.filter(sample =>
            currentTime - sample.time <= 100
        );

    if(musicDragSamples.length >= 2){

        const firstSample =
            musicDragSamples[0];

        const lastSample =
            musicDragSamples[
                musicDragSamples.length - 1
            ];

        const deltaTime =
            lastSample.time - firstSample.time;

        if(deltaTime > 0){

            musicDragVelocity =
                (lastSample.x - firstSample.x) /
                deltaTime;

        }

    }else{

        musicDragVelocity = 0;

    }

    let newPosition =
        musicStartPositionX + deltaX;

    newPosition =
        normalizeMusicPosition(
            newPosition,
            track
        );

    track.style.transform =
        `translateX(${newPosition}px)`;

    event.preventDefault();
}


function startMusicInertia(){

    if(musicInertiaFrame !== null){

        cancelAnimationFrame(musicInertiaFrame);

        musicInertiaFrame = null;

    }

    let velocity = Math.max(
        -4.0,
        Math.min(4.0, musicDragVelocity)
    );

    const friction = 0.965;
    const minimumVelocity = 0.02;

    let lastFrameTime = performance.now();

    function animateInertia(){

        const currentTime = performance.now();

        const deltaTime = currentTime - lastFrameTime;

        lastFrameTime = currentTime;

        const windowBox =
            document.querySelector(".music-window");

        const track =
            windowBox?.querySelector(".music-track");

        if(!windowBox || !track){
            musicInertiaFrame = null;
            return;
        }

        let currentPosition =
            getMusicPositionX(track);

        let newPosition =
            currentPosition + velocity * deltaTime;

        newPosition =
            normalizeMusicPosition(
                newPosition,
                track
            );

        track.style.transform =
            `translateX(${newPosition}px)`;

        const frictionFactor =
            Math.pow(friction, deltaTime / 16.67);

        velocity *= frictionFactor;

        if(Math.abs(velocity) < minimumVelocity){

            musicInertiaFrame = null;

            checkMusicScroll();

            return;
        }

        musicInertiaFrame =
            requestAnimationFrame(animateInertia);

    }

    musicInertiaFrame =
        requestAnimationFrame(animateInertia);

}


function endMusicDrag(){

    if(!musicDragging){
        return;
    }

    musicDragging = false;

    const windowBox =
        document.querySelector(".music-window");

    if(windowBox){
        windowBox.classList.remove(
            "manual-dragging"
        );
    }

    const lastSample =
        musicDragSamples[
            musicDragSamples.length - 1
        ];

    if(
        !lastSample ||
        performance.now() - lastSample.time > 100
    ){
        musicDragVelocity = 0;
    }

    if(Math.abs(musicDragVelocity) > 0.02){

        startMusicInertia();

    }else{

        musicDragEndTimeout = setTimeout(() => {

            const track =
                document.querySelector(".music-track");

            musicDragEndTimeout = null;

            if(!track){
                return;
            }

            checkMusicScroll();

        }, 800);

    }
}


document.addEventListener(
    "mousedown",
    event => {

        if(
            event.target.closest(
                ".music-window"
            )
        ){

            startMusicDrag(event);

        }

    }
);


document.addEventListener(
    "mousemove",
    event => {

        if(musicDragging){

            moveMusicDrag(event);

        }

    }
);


document.addEventListener(
    "mouseup",
    () => {

        endMusicDrag();

    }
);


document.addEventListener(
    "touchstart",
    event => {

        if(
            event.target.closest(
                ".music-window"
            )
        ){

            startMusicDrag(event);

        }

    },
    {passive:false}
);


document.addEventListener(
    "touchmove",
    event => {

        if(musicDragging){

            moveMusicDrag(event);

        }

    },
    {passive:false}
);


document.addEventListener(
    "touchend",
    () => {

        endMusicDrag();

    }
);

async function updateMetadata(){

    if(metadataBusy){
        return;
    }

    metadataBusy = true;

    const controller = new AbortController();

    const timeout = setTimeout(() => {

        controller.abort();

    }, 5000);

    try{

        const metadataUrl = IS_LOCAL_TEST
            ? "/test-data/metadata.json"
            : "/hls/metadata/current.json";

        const response = await fetch(

            metadataUrl + "?t=" + Date.now(),

            {
                cache:"no-store",
                signal:controller.signal,

                headers:{
                    "Cache-Control":"no-cache"
                }
            }
        );

        clearTimeout(timeout);

        if(!response.ok){
            throw new Error("Metadata offline");
        }

        const current = await response.json();

        const title =
            current.stream_title?.trim() ||
            "Dj. Duguetto no BITs";

        const displayTitle =
            '<span class="music-prefix">' +
            getScheduledMessage(prefixSchedule) +
            '</span>' +

            '<span class="music-separator">... </span>' +
            '<span class="music-song"> ' +
             title +
            '</span>   ' +

            '<span class="music-separator">     &lt;&lt;&lt; </span>' +

            '<span class="music-brand">' +
            '<span class="music-brand-radio">RADIO</span> ' +
            '<span class="music-brand-name">FAVELA BEATS</span>' +
            '</span>' +

            '<span class="music-separator"> &gt;&gt;&gt;     </span>' +

            '<span class="music-slogan">' +
            getScheduledMessage(sloganSchedule) +
            '     </span>' +

            '<span class="music-separator">  </span>';


        let totalListeners = 12;

        if(!IS_LOCAL_TEST){

            const statusResponse = await fetch(

                "/status-json.xsl?t=" + Date.now(),

                {
                    cache:"no-store",

                    headers:{
                        "Cache-Control":"no-cache"
                    }
                }
           );

            const statusData = await statusResponse.json();

        let sources = statusData.icestats.source;

        if(!Array.isArray(sources)){
            sources = [sources];
        }


        const PUBLIC_MOUNTS = [
            "/radio.mp3",
            "/radio64.aac",
            "/radio128.aac",
            "/radio192.aac"
        ];

        totalListeners = 0;

        sources.forEach(source => {

            if(
                source.listenurl &&
                PUBLIC_MOUNTS.some(mount =>
                    source.listenurl.includes(mount)
                )
            ){
                totalListeners += Number(source.listeners || 0);
            }

        });

        }

        document.getElementById("listeners")
            .innerText =
            "🎧 Ouvintes ao vivo: " + totalListeners;

        metadataFails = 0;

        if(title !== lastTitle){

            lastTitle = title;

            // document.getElementById("music").innerHTML =
            //     '<span class="music-icon">🎵</span><span class="music-text">' + title + '</span>';
            document.getElementById("music").innerHTML =
                '<span class="music-icon">🎵</span>' +
                '<div class="music-window">' +
                '<div class="music-track">' +
                '<span class="music-text">' +
                displayTitle +
                '</span>' +
                '<span class="music-text">' +
                displayTitle +
                '</span>' +
                '</div>' +
                '</div>';
                checkMusicScroll();

                scheduleCoverUpdate();
        }

    }catch(e){

        metadataFails++;

        if(metadataFails >= 3){

            // document.getElementById("music")
            //     .innerHTML =
            //     '<span class="music-icon">🎵</span> <span class="music-text">Reconectando...</span>';
            document.getElementById("music").innerHTML =
                '<span class="music-icon">🎵</span>' +
                '<div class="music-window">' +
                '<span class="music-text">' +
                "Reconectando..." +
                '</span>' +
                '</div>';
        }

    }finally{

        clearTimeout(timeout);

        metadataBusy = false;
    }
}

document.addEventListener(
    "visibilitychange",
    () => {

    if(!document.hidden){

        updateMetadata();

        if(
            reconnectPending &&
            !manualStop &&
            currentStream
        ){

            console.log(
                "[RECONNECT] retomando tentativa pendente"
            );

            scheduleReconnect("foreground");
        }
    }
});

window.addEventListener("offline", () => {

    console.log("[NETWORK] conexão perdida");

    if(
        manualStop ||
        !currentStream
    ){
        return;
    }

    reconnectPending = true;

    clearTimeout(reconnectTimer);
    reconnectTimer = null;

});

window.addEventListener("online", () => {

    console.log("[NETWORK] internet voltou");

    updateMetadata();

    if(manualStop){
        console.log(
            "[NETWORK] reconexão ignorada - parada manual"
        );
        return;
    }

    if(!currentStream){
        return;
    }

    if(streamPlaying && !reconnectPending){
        console.log(
            "[NETWORK] player ainda está reproduzindo"
        );
        return;
    }

    scheduleReconnect("online");

});

updateMetadata();

updateCover();

setInterval(() => {

    if(!document.hidden){

        updateMetadata();
    }

}, 5000);

setInterval(() => {

    if(!document.hidden){

        updateScheduledMessages();
    }

}, 1000);

setInterval(() => {

    if(!document.hidden){

        updateCover();
    }

}, 10000);


const defaultCoverSrc = "/img/cover-default.png";
let lastCoverMode = "default";
let coverUpdateTimer = null;

function setDefaultCover(){

    const cover =
        document.getElementById("coverArt");

    if(lastCoverMode === "default"){
        return;
    }

    if(currentCoverObjectUrl){
        URL.revokeObjectURL(currentCoverObjectUrl);
        currentCoverObjectUrl = "";
    }

    cover.src = defaultCoverSrc;

    cover.classList.add("default-cover");

    lastCoverMode = "default";
}

setDefaultCover();

updateCover();

function scheduleCoverUpdate(delay = 1500){

    clearTimeout(coverUpdateTimer);

    coverUpdateTimer =
        setTimeout(updateCover, delay);
}

setTimeout(checkMusicScroll, 100);

async function updateCover(){

    const cover =
        document.getElementById("coverArt");

    const testImage = new Image();

    const newSrc = IS_LOCAL_TEST
        ? "/test-data/cover.jpg?t=" + Date.now()
        : "/cover.jpg?t=" + Date.now();

    testImage.onload = function(){

        cover.src = newSrc;

        cover.classList.remove("default-cover");

        lastCoverMode = "live";
    };

    testImage.onerror = function(){

        cover.src = defaultCoverSrc;

        cover.classList.add("default-cover");

        lastCoverMode = "default";
    };

    testImage.src = newSrc;
}

async function reconnectStream(){

    console.log("[RECONNECT]", Date.now());

    if(manualStop){
        console.log("[RECONNECT] ignorado - parada manual");
        return;
    }

    if(!currentStream){
        return;
    }

    if(document.hidden){

        reconnectPending = true;

        console.log(
            "[RECONNECT] pendente - página oculta"
        );

        return;
    }

    if(reconnectInProgress){
        console.log("[RECONNECT] já existe uma reconexão em andamento");
        return;
    }

    const operationId = streamOperationId;
    const streamUrl = currentStream;

    reconnectInProgress = true;
    streamPlaying = false;
    reconnectAttempts++;
    let retryNeeded = false;

    console.log(
        "[RECONNECT] tentativa #" +
        reconnectAttempts
    );

    try{

        // Derruba completamente a conexão anterior
        player.pause();
        player.removeAttribute("src");
        player.src = "";
        player.load();

        await new Promise(
            resolve => setTimeout(resolve, 1000)
        );

        if(document.hidden){

            reconnectPending = true;

            console.log(
                "[RECONNECT] pendente - tela apagada durante a tentativa"
            );

            return;
        }

        if(
            operationId !== streamOperationId ||
            manualStop ||
            currentStream !== streamUrl
        ){
            console.log(
                "[RECONNECT] operação cancelada - transmissão alterada"
            );
            return;
        }

        // Valida a sessão antes de restabelecer o áudio
        const authReady = await ensureAuthSession();

        if(!authReady){
            throw new Error("[AUTH] sessão indisponível na reconexão");
        }

        if(
            operationId !== streamOperationId ||
            manualStop ||
            currentStream !== streamUrl
        ){
            console.log(
                "[RECONNECT] operação cancelada após validação"
            );
            return;
        }

        // Cria uma nova conexão
        player.src =
            streamUrl +
            "?reconnect=" +
            Date.now();

        player.load();

        await player.play();

        console.log(
            "[RECONNECT] nova conexão solicitada"
        );

    }catch(e){

        console.log(
            "[RECONNECT] falha na tentativa"
        );

        if(document.hidden){
            reconnectPending = true;
        }else{
            retryNeeded = true;
        }

    }finally{

        reconnectInProgress = false;

        if(
            retryNeeded &&
            operationId === streamOperationId &&
            !manualStop &&
            currentStream === streamUrl
        ){
            scheduleReconnect("retry");
        }

    }
}


function scheduleReconnect(reason){

    if(manualStop){
        console.log(
            "[RECONNECT] ignorado - parada manual"
        );
        return;
    }

    if(!currentStream){
        return;
    }

    if(document.hidden){
        reconnectPending = true;

        console.log(
            "[RECONNECT] pendente - página oculta"
        );

        return;
    }

    if(reconnectInProgress){
        return;
    }

    clearTimeout(reconnectTimer);

    reconnectTimer =
        setTimeout(() => {

            reconnectStream();

        }, 5000);

    reconnectPending = false;

    console.log(
        "[RECONNECT] agendada:",
        reason
    );
}


player.addEventListener("error", () => {

    streamPlaying = false;

    scheduleReconnect("error");

});


player.addEventListener("stalled", () => {

    streamPlaying = false;

    scheduleReconnect("stalled");

});


player.addEventListener("abort", () => {

    streamPlaying = false;

    scheduleReconnect("abort");

});


player.addEventListener("ended", () => {

    streamPlaying = false;

    scheduleReconnect("ended");

});


player.addEventListener("playing", () => {

    streamPlaying = true;
    reconnectPending = false;

    reconnectAttempts = 0;

    clearTimeout(reconnectTimer);
});

[
    "loadstart",
    "loadedmetadata",
    "canplay",
    "play",
    "playing",
    "pause",
    "waiting",
    "stalled",
    "error",
    "abort",
    "ended"
].forEach(eventName => {

    player.addEventListener(eventName, () => {

        console.log(
            "[PLAYER]",
            eventName,
            {
                networkState: player.networkState,
                readyState: player.readyState,
                currentSrc: player.currentSrc
            }
        );

    });

});
