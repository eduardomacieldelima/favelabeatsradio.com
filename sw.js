self.addEventListener("install", event => {
    self.skipWaiting();
});

self.addEventListener("activate", event => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener("message", event => {

    if(event.data?.type === "SKIP_WAITING"){
        self.skipWaiting();
    }

});

self.addEventListener("fetch", event => {

    const url =
        new URL(event.request.url);

    if(url.origin !== self.location.origin){
        return;
    }

    if(url.pathname !== "/cover.jpg"){
        return;
    }

    event.respondWith(
        fetch(event.request).then(response => {
            if(response.ok){
                return response;
            }

            return fetch("/img/cover-default.png");
        }).catch(() => {
            return fetch("/img/cover-default.png");
        })
    );
});
