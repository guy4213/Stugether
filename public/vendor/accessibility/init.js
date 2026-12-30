// Accessibility toolbar for Stugether (app + landing page).
// Widget: "accessibility" v6.1.0 by Ran Buchnik, MIT (./LICENSE).
// Icons: Material Icons, Apache-2.0 (./LICENSE-material-icons).
// Everything is served from this site: no request leaves it.
// The accessibility statement is linked from each site's footer.
(function () {
  var script = document.currentScript;
  var base = script.src.replace(/init\.js(\?.*)?$/, "");
  // Pages that size text in px (the landing page) need the widget's px mode.
  var pixelMode = script.getAttribute("data-text-pixel-mode") === "true";

  function start() {
    if (!window.Accessibility || window.__sgAccessibility) return;
    window.__sgAccessibility = new window.Accessibility({
      icon: {
        fontFaceSrc: [base + "material-icons.css"],
        fontClass: "material-icons",
      },
      labels: {
        resetTitle: "איפוס הגדרות",
        closeTitle: "סגירה",
        menuTitle: "תפריט נגישות",
        increaseText: "הגדלת טקסט",
        decreaseText: "הקטנת טקסט",
        increaseTextSpacing: "הגדלת ריווח בין אותיות",
        decreaseTextSpacing: "הקטנת ריווח בין אותיות",
        increaseLineHeight: "הגדלת ריווח בין שורות",
        decreaseLineHeight: "הקטנת ריווח בין שורות",
        invertColors: "היפוך צבעים",
        grayHues: "גווני אפור",
        underlineLinks: "הדגשת קישורים",
        bigCursor: "סמן גדול",
        readingGuide: "סרגל קריאה",
        textToSpeech: "הקראת טקסט",
        speechToText: "הכתבה קולית",
        disableAnimations: "עצירת אנימציות",
        hotkeyPrefix: "קיצור מקשים: ",
      },
      language: { textToSpeechLang: "he-IL", speechToTextLang: "he-IL" },
      // v6.1.0 also reads the old top-level key when speaking.
      textToSpeechLang: "he-IL",
      // Speech to text needs a cloud speech service in most browsers; leave it out.
      modules: { speechToText: false },
      // Ctrl+Alt is AltGr on many keyboards: hotkeys would clash with typing.
      hotkeys: { enabled: false },
      textPixelMode: pixelMode,
    });
  }

  var lib = document.createElement("script");
  lib.src = base + "accessibility.min.js";
  lib.async = true;
  lib.onload = start;
  document.head.appendChild(lib);
})();
