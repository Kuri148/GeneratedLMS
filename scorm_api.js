/* Minimal SCORM 1.2 API wrapper.
   Finds the LMS API object in parent/opener frames and exposes
   simple helpers. Degrades gracefully when run outside an LMS. */
(function (global) {
  var API = null;
  var found = false;

  function findAPI(win) {
    var tries = 0;
    while (win.API == null && win.parent != null && win.parent != win) {
      tries++;
      if (tries > 10) return null;
      win = win.parent;
    }
    return win.API;
  }

  function getAPI() {
    if (API) return API;
    var theAPI = findAPI(window);
    if (theAPI == null && window.opener != null) {
      theAPI = findAPI(window.opener);
    }
    API = theAPI;
    return API;
  }

  var SCORM = {
    init: function () {
      var api = getAPI();
      if (!api) { console.warn("SCORM API not found - running standalone."); return false; }
      found = api.LMSInitialize("") === "true";
      if (found) {
        // mark as started/incomplete if not already completed
        var status = api.LMSGetValue("cmi.core.lesson_status");
        if (status === "not attempted" || status === "") {
          api.LMSSetValue("cmi.core.lesson_status", "incomplete");
        }
        api.LMSCommit("");
      }
      return found;
    },
    get: function (key) {
      var api = getAPI();
      if (!api || !found) return "";
      return api.LMSGetValue(key);
    },
    set: function (key, val) {
      var api = getAPI();
      if (!api || !found) return false;
      var ok = api.LMSSetValue(key, String(val)) === "true";
      api.LMSCommit("");
      return ok;
    },
    setScore: function (score, min, max) {
      this.set("cmi.core.score.raw", score);
      this.set("cmi.core.score.min", (min == null ? 0 : min));
      this.set("cmi.core.score.max", (max == null ? 100 : max));
    },
    complete: function () { this.set("cmi.core.lesson_status", "completed"); },
    passed: function () { this.set("cmi.core.lesson_status", "passed"); },
    failed: function () { this.set("cmi.core.lesson_status", "failed"); },
    setTime: function (t) { this.set("cmi.core.session_time", t); },
    finish: function () {
      var api = getAPI();
      if (!api || !found) return false;
      api.LMSCommit("");
      return api.LMSFinish("") === "true";
    },
    available: function () { return !!getAPI(); }
  };

  global.SCORM = SCORM;
})(window);
