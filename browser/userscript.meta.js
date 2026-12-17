// ==UserScript==
// @name            TsCord
// @description     A Discord client mod - Web version
// @version         %version%
// @author          TsCord (https://github.com/TsCord)
// @namespace       https://github.com/imfliby/TsCord
// @supportURL      https://github.com/imfliby/TsCord
// @icon            https://raw.githubusercontent.com/Equicord/TsCord/refs/heads/main/browser/icons/icon-256.png
// @license         GPL-3.0
// @match           *://*.discord.com/*
// @grant           GM_xmlhttpRequest
// @grant           unsafeWindow
// @run-at          document-start
// @compatible      chrome Chrome + Tampermonkey or Violentmonkey
// @compatible      firefox Firefox Tampermonkey
// @compatible      opera Opera + Tampermonkey or Violentmonkey
// @compatible      edge Edge + Tampermonkey or Violentmonkey
// @compatible      safari Safari + Tampermonkey or Violentmonkey
// ==/UserScript==


// this UserScript DOES NOT work on Firefox with Violentmonkey or Greasemonkey due to a bug that makes it impossible
// to overwrite stuff on the window on sites that use CSP. Use Tampermonkey or use a chromium based browser
// https://github.com/violentmonkey/violentmonkey/issues/997

// this is a compiled and minified version of TsCord. For the source code, visit the GitHub repo
