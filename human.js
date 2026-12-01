/* The free weeks' AI: proof of a real person, with Cloudflare Turnstile (invisible). Studyboard's app and site load this page hidden
   (01-ai.js aiHumanToken); it runs Turnstile with the site key it's given (?k=) and sends the one-time token back to the page that
   loaded it, only if that is Studyboard's own app or site. The AI server checks the token with Cloudflare. Only Studyboard's apps
   and site may frame this page (its headers). */
(function(){
  "use strict";
  var OK = ["https://studyboardapp.com", "capacitor://localhost", "app://studioso", "https://localhost"];
  var key = new URLSearchParams(location.search).get("k") || "";
  function send(token){ if (window.parent === window) return; OK.forEach(function(o){ try { window.parent.postMessage({type: "sb-human", token: token || ""}, o); } catch (e) {} }); }
  if (!/^[0-9A-Za-z_-]{10,80}$/.test(key)) { send(""); return; }
  window.sbHumanReady = function(){
    try {
      window.turnstile.render(document.body.appendChild(document.createElement("div")), {sitekey: key, action: "free-ai", appearance: "interaction-only",
        callback: function(t){ send(t); }, "error-callback": function(){ send(""); }, "expired-callback": function(){ send(""); }, "timeout-callback": function(){ send(""); }});
    } catch (e) { send(""); }
  };
  var s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=sbHumanReady&render=explicit"; s.async = true;
  s.onerror = function(){ send(""); }; document.head.appendChild(s);
})();
