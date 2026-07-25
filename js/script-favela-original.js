console.log("SCRIPT CARREGADO");                                                                           
const player = document.getElementById("player");                                                          
                                                                                                           

const volumeSlider =
    document.getElementById("volumeSlider");

const volumeValue = document.getElementById("volumeValue");

player.volume = 1;

volumeSlider.addEventListener("input", () => {

    const volume =
        volumeSlider.value / 100;

    player.volume = volume;

    volumeValue.innerText =
        volumeSlider.value + "%";

volumeSlider.style.background =
        `linear-gradient(to right, #9DFF00 ${volumeSlider.value}%, #33333300 ${volumeSlider.value}%)`;

});


let currentStream = "";
let pausedStream = "";

let lastTitle = "";
let metadataBusy = false;
let metadataFails = 0;

let reconnectTimer = null;
let reconnectAttempts = 0;
let serviceWorkerReady = Promise.resolve(false);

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
        .register("/sw.js?v=20260531-13", {
            updateViaCache:"none"
        })
        .then(registration => {
            registration.update();
            return navigator.serviceWorker.ready;
        })
        .then(waitForServiceWorkerController)
        .catch(() => false);
}

function stopStream(){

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

    // se clicou no mesmo → stop
    if(currentStream === url){
        stopStream();
        return;
    }

    document.querySelectorAll(".stream-btn")
        .forEach(btn => btn.classList.remove("active"));

    button.classList.add("active");

    currentStream = url;
    pausedStream = "";

    try {
        player.pause();
        player.src = "";
        player.load();

        await new Promise(r => setTimeout(r, 100));

        player.src =
            url + "?t=" + Date.now();
        player.load();

        const playPromise = player.play();

        if(playPromise !== undefined){
            await playPromise;
        }

    } catch(err) {

        setTimeout(() => {
            player.src =
                url + "?t=" + Date.now();
            player.load();
            player.play().catch(()=>{});
        }, 300);
    }
}


player.addEventListener("pause", () => {

    if(player.ended){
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
        document.querySelector(".music-text");

    const windowBox =
        document.querySelector(".music-window");

    if(!text || !windowBox){
        return;
    }

    text.classList.remove("scrolling");

    if(text.scrollWidth >
       windowBox.clientWidth){

        text.classList.add("scrolling");
    }
}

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

        const response = await fetch(

            "/status-json.xsl?t=" + Date.now(),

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
            throw new Error("Icecast offline");
        }

        const data = await response.json();

        let sources = data.icestats.source;

        if(!Array.isArray(sources)){
            sources = [sources];
        }

        const mp3Source = sources.find(s =>
    s.listenurl &&
    s.listenurl.includes("radio.mp3")
);

        const title =
            mp3Source?.title?.trim() ||
            "Dj. Duguetto no BITs";

        const totalListeners =
            sources.reduce((acc, s) =>
                acc + (s.listeners || 0), 0);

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
                '<span class="music-text">' +
                title +
                '</span>' +
                '</div>';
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
    }
});

window.addEventListener("online", () => {

    updateMetadata();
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

    const newSrc =
        "/cover.jpg?t=" + Date.now();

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

    if(!currentStream){
        return;
    }

    if(document.hidden){
        return;
    }

    reconnectAttempts++;

    try{

        player.pause();

        player.src = "";
        player.load();

        await new Promise(r => setTimeout(r, 1000));

        player.src =
            currentStream +
            "?reconnect=" +
            Date.now();

        player.load();

        await player.play();

        reconnectAttempts = 0;

    }catch(e){
    }
}

player.addEventListener("error", () => {

    clearTimeout(reconnectTimer);

    reconnectTimer =
        setTimeout(reconnectStream, 3000);
});

player.addEventListener("stalled", () => {

    clearTimeout(reconnectTimer);

    reconnectTimer =
        setTimeout(reconnectStream, 3000);
});

player.addEventListener("abort", () => {

    clearTimeout(reconnectTimer);

    reconnectTimer =
        setTimeout(reconnectStream, 3000);
});

player.addEventListener("ended", () => {

    clearTimeout(reconnectTimer);

    reconnectTimer =
        setTimeout(reconnectStream, 3000);
});

player.addEventListener("playing", () => {

    reconnectAttempts = 0;

    clearTimeout(reconnectTimer);
});
