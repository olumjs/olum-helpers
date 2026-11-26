/**
 * @name olum-helpers
 * @version 0.2.0
 * @copyright 2026
 * @author Eissa Saber
 * @license MIT
 */

import { Localize, t } from "./utils/localize";
import { origin } from "./utils/origin";
export default (function () {
  "use strict";

  var global = typeof self !== "undefined" ? self : this;

  function isDef(val) {
    return val !== undefined && val !== null;
  }

  function isDev() {
    return ["localhost", "127.0.0.1"].indexOf(global.location.hostname) !== -1;
  }

  function isObj(obj) {
    return obj !== null && typeof obj === "object";
  }

  function isFullArr(arr) {
    return !!(isObj(arr) && Array.isArray(arr) && arr.length);
  }

  function isFullObj(obj) {
    return !!(
      isObj(obj) &&
      Array.isArray(Object.keys(obj)) &&
      Object.keys(obj).length
    );
  }

  /* String Methods - uppercase, lowercase, capitalize */
  String.prototype.upper = function () {
    return this.toUpperCase();
  };
  String.prototype.lower = function () {
    return this.toLowerCase();
  };
  String.prototype.cap = function () {
    return this.toLowerCase()
      .split(" ")
      .map(function (word) {
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .join(" ");
  };

  /* shortcut for add/remove event listeners */
  function on(event, cb, propagation) {
    if (!isDef(propagation)) propagation = false;
    return this.addEventListener(event, cb, propagation);
  }

  function off(event, cb, propagation) {
    if (!isDef(propagation)) propagation = false;
    return this.removeEventListener(event, cb, propagation);
  }
  Element.prototype.on = on;
  Element.prototype.off = off;
  Document.prototype.on = on;
  Document.prototype.off = off;
  global.on = on;
  global.off = off;

  /* toggle height of elements */
  Element.prototype.toggle = function (time) {
    if (!isDef(time)) time = 0.3;
    var elm = this;
    elm.style.transition = "height " + time + "s ease-in-out";
    elm.style.overflow = "hidden";
    elm.style.height = elm.clientHeight + "px";
    setTimeout(function () {
      if (elm.clientHeight == 0) {
        elm.style.height = "auto";
        var h = elm.clientHeight + "px";
        elm.style.height = "0";
        setTimeout(function () {
          elm.style.height = h;
        }, 0);
      } else elm.style.height = "0";
    }, 100);
  };

  /* works in browser in dev mode */
  function debug(args, level) {
    if (!isDef(level)) level = "log";
    level = level == "err" ? "error" : level;
    if (isDev())
      Array.isArray(args)
        ? console[level].apply(console, args)
        : console[level](args);
  }

  /* nodes selector */
  function $(target, level, el) {
    if (!isDef(el)) el = document;
    if (typeof target == "string") {
      var elms = [].slice.call(el.querySelectorAll(target));
      if (isFullArr(elms)) {
        if (isDef(level) && level === true) return elms;
        else return elms[0];
      } else {
        if (isDef(level)) return [];
        else return null;
      }
    } else {
      if (!Array.isArray(target) && target && target instanceof Element) {
        target.get = function (t, l) {
          return $(t, l, target);
        };
      }
      return target;
    }
  }

  function emit(event, data) {
    window.dispatchEvent(new CustomEvent(event, { detail: data }));
  }

  return {
    $,
    debug,
    emit,
    Localize,
    t,
    origin,
  };
})();
