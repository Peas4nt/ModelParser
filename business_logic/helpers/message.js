var zip = new JSZip();
let folder = zip.folder('collection');

var button_dw = false;
var textures_expected = 0;  // how many textures registered via drawhookcanvas
var textures_saved = 0;     // how many textures saved via drawhookimg

// --- Model stabilization tracking ---
var models_last_count = -1;      // model count at the time of the last check
var models_stable_timer = null;  // stabilization timer
var is_models_stable = false;    // wait for timer to finish
var MODELS_STABLE_DELAY = 10000; // ms — wait longer (10s) for stabilization in large models

// --- Texture stabilization tracking ---
var textures_last_expected = -1;   // textures_expected at the last texture-stability check
var textures_stable_timer = null;  // stabilization timer for textures
var is_textures_stable = false;    // true only after textures stop arriving
var TEXTURES_STABLE_DELAY = 8000;  // ms — wait 8s after last new texture before showing button

var info_overlay = null;
var updateInfoOverlay = function(text, color) {
    if (!info_overlay) {
        info_overlay = document.createElement("div");
        info_overlay.style.position = "fixed";
        info_overlay.style.bottom = "20px";
        info_overlay.style.left = "20px";
        info_overlay.style.padding = "10px 15px";
        info_overlay.style.background = "rgba(0, 0, 0, 0.8)";
        info_overlay.style.color = "white";
        info_overlay.style.borderRadius = "5px";
        info_overlay.style.zIndex = "999999";
        info_overlay.style.fontFamily = "sans-serif";
        info_overlay.style.fontSize = "14px";
        info_overlay.style.pointerEvents = "none";
        document.body.appendChild(info_overlay);
    }
    if (text === null) {
        info_overlay.style.display = 'none';
    } else {
        info_overlay.style.display = 'block';
        info_overlay.innerHTML = text;
        if (color) info_overlay.style.borderLeft = "4px solid " + color;
    }
};

var func_drawGeometry = /(this\._stateCache\.drawGeometry\(this\._graphicContext,t\))/g;
var fund_drawArrays = /t\.drawArrays\(t\.TRIANGLES,0,6\)/g;
var func_renderInto1 = /A\.renderInto\(n,E,R/g; //20 jun 2023 fix
var func_renderInto2 = /g\.renderInto=function\(e,i,r/g;
var func_getResourceImage = /getResourceImage:function\(e,t\){/g;

var func_test = /apply:function\(e\){var t=e instanceof r\.Geometry;/g

var addbtnfunc;

// ─── Log utility ──────────────────────────────────────────────────────────────
var orig_log = console.log.bind(console);
var orig_warn = console.warn.bind(console);
var orig_err = console.error.bind(console);

var log = {
    _ts: function () {
        return new Date().toISOString().slice(11, 23); // HH:MM:SS.mmm
    },
    info: function (msg) {
        orig_log(`[SKF ${log._ts()}] INFO: ${msg}`);
    },
    ok: function (msg) {
        orig_log(`[SKF ${log._ts()}] OK: ${msg}`);
    },
    warn: function (msg) {
        orig_warn(`[SKF ${log._ts()}] WARN: ${msg}`);
    },
    err: function (msg) {
        orig_err(`[SKF ${log._ts()}] ERR: ${msg}`);
    },
    geo: function (msg) {
        orig_log(`[SKF ${log._ts()}] GEO: ${msg}`); 
    },
    tex: function (msg) {
        orig_log(`[SKF ${log._ts()}] TEX: ${msg}`);
    },
    zip: function (msg) {
        orig_log(`[SKF ${log._ts()}] ZIP: ${msg}`);
    },
    inject: function (msg) {
        orig_log(`[SKF ${log._ts()}] INJECT: ${msg}`);
    },
};
// ──────────────────────────────────────────────────────────────────────────────

(function () {
    'use strict';
    var window = unsafeWindow;
    log.info('UserScript initialized');

    window.allmodel = [];
    var saveimagecache2 = {};
    var objects = {};

    var saveimage_to_list = function (url, file_name) {
        if (!saveimagecache2[url]) {
            var mdl = {
                name: file_name
            }
            saveimagecache2[url] = mdl;
        }
    }

    // ─── Readiness check ─────────────────────────────────────────────────────
    // Button is shown only when:
    //   1. At least one model is present
    //   2. All registered textures have been saved
    //   3. Model count hasn't changed for MODELS_STABLE_DELAY ms (geometry has stabilized)
    var checkReadyToShowButton = function () {
        var modelCount = window.allmodel ? window.allmodel.length : 0;
        log.info(`checkReady → models: ${modelCount}  textures: ${textures_saved}/${textures_expected}  stable: ${is_models_stable ? 'yes' : 'no'}  tex_stable: ${is_textures_stable ? 'yes' : 'no'}`);

        if (button_dw) return;

        if (modelCount === 0) {
            if (updateInfoOverlay) updateInfoOverlay(`Searching models... (0 found)`, '#f44336');
            log.warn('No models yet, waiting...');
            return;
        }

        // New models arrived — reset the geometry stabilization timer
        if (modelCount !== models_last_count) {
            models_last_count = modelCount;
            is_models_stable = false;
            if (models_stable_timer) clearTimeout(models_stable_timer);
            log.info(`New model added (total ${modelCount}), restarting stabilization timer ${MODELS_STABLE_DELAY}ms`);

            if (updateInfoOverlay) updateInfoOverlay(`Loading... found parts [${modelCount}]. Waiting: ${(MODELS_STABLE_DELAY/1000).toFixed(1)}s for more...`, '#ff9800');

            models_stable_timer = setTimeout(function() {
                is_models_stable = true;
                checkReadyToShowButton();
            }, MODELS_STABLE_DELAY);
            return;
        }

        // Geometry timer hasn't finished yet — DO NOTHING
        if (!is_models_stable) {
            return;
        }

        // --- Texture stabilization phase ---
        // New textures are still being registered — reset the texture stability timer
        if (textures_expected !== textures_last_expected) {
            textures_last_expected = textures_expected;
            is_textures_stable = false;
            if (textures_stable_timer) clearTimeout(textures_stable_timer);
            log.info(`New texture registered (total expected ${textures_expected}), restarting texture stability timer ${TEXTURES_STABLE_DELAY}ms`);

            if (updateInfoOverlay) updateInfoOverlay(`Models loaded [${modelCount}]. Textures registering [${textures_saved}/${textures_expected}]... waiting ${(TEXTURES_STABLE_DELAY/1000).toFixed(1)}s`, '#ff9800');

            textures_stable_timer = setTimeout(function() {
                is_textures_stable = true;
                checkReadyToShowButton();
            }, TEXTURES_STABLE_DELAY);
            return;
        }

        // Texture registration timer hasn't finished — DO NOTHING
        if (!is_textures_stable) {
            return;
        }

        // All texture registrations are stable — now wait for saves to catch up
        if (textures_expected > 0 && textures_saved < textures_expected) {
            if (updateInfoOverlay) updateInfoOverlay(`Models loaded [${modelCount}]. Saving textures [${textures_saved}/${textures_expected}]...`, '#2196f3');
            log.warn(`Not all textures saved yet (${textures_saved}/${textures_expected}), waiting...`);
            return;
        }

        // Everything is ready!
        if (updateInfoOverlay) updateInfoOverlay(`All ${modelCount} parts ready! Download available.`, '#4caf50');
        setTimeout(function() { if (updateInfoOverlay) updateInfoOverlay(null); }, 5000);

        log.ok(`All loaded! Models: ${modelCount}, textures: ${textures_saved}/${textures_expected} → showing button`);
        addbtnfunc();
    }

    addbtnfunc = function () {
        var p = document.evaluate("//div[@class='titlebar']", document, null, 9, null).singleNodeValue;
        if (p && !button_dw) {
            log.ok('DOWNLOAD button added to titlebar');
            var btn = document.createElement("a");
            btn.setAttribute("class", "control");
            btn.id = "download-btn";
            btn.innerHTML = "DOWNLOAD";
            btn.style.backgroundColor = "#1caad9";
            btn.style.color = "white";
            btn.style.padding = "8px";
            btn.style.borderRadius = "4px";
            btn.style.cursor = "pointer";
            btn.style.transition = "background-color 0.2s ease-in-out";
            btn.addEventListener("mouseenter", function () {
                btn.style.backgroundColor = "#1c88bb";
            });
            btn.addEventListener("mouseleave", function () {
                btn.style.backgroundColor = "#1caad9";
            });
            btn.addEventListener("click", dodownload, false);
            p.appendChild(btn);
            button_dw = true;
        } else if (!p) {
            log.warn('titlebar not in DOM yet, retrying in 1s');
            setTimeout(addbtnfunc, 1000);
        }
    }

    var dodownload = function () {
        log.ok(`Starting download: ${window.allmodel.length} models, ${textures_saved} textures`);
        var idx = 0;
        window.allmodel.forEach(function (obj) {
            try {
                var mdl = {
                    name: "model_" + idx,
                    obj: parseobj(obj)
                }
                var vertexCount = mdl.obj.vertex ? (mdl.obj.vertex.length / 3 | 0) : 0;
                log.geo(`Processing model_${idx}: vertices=${vertexCount} normals=${(mdl.obj.normal ? mdl.obj.normal.length : 0) / 3 | 0} uv=${(mdl.obj.uv ? mdl.obj.uv.length : 0) / 2 | 0} primitives=${mdl.obj.primitives ? mdl.obj.primitives.length : 0}`);
                if (vertexCount === 0) {
                    log.warn(`model_${idx} — 0 vertices, OBJ would be empty! Skipping.`);
                } else {
                    dosavefile(mdl);
                }
            } catch (e) {
                log.err(`Error processing model_${idx}: ` + e.toString());
            }
            idx++;
        })
        PackAll();
    }

    var PackAll = function () {
        var fileCount = 0;
        for (var obj in objects) {
            var size = objects[obj].size !== undefined ? objects[obj].size : '?';
            log.zip(`Packing: ${obj} (${size} bytes)`);
            folder.file(obj, objects[obj], { binary: true });
            fileCount++;
        }
        log.zip(`Total files in archive: ${fileCount}`);

        var file_name = document.getElementsByClassName('model-name__label')[0].textContent;
        log.ok(`Generating ZIP: "${file_name}.zip"`);
        folder.generateAsync({ type: "blob" }).then(content => {
            log.ok(`ZIP ready: ${(content.size / 1024).toFixed(1)} KB → saving`);
            saveAs(content, file_name + ".zip");
        });
    }

    var parseobj = function (obj) {
        var list = [];
        if (obj._primitives) {
            obj._primitives.forEach(function (p) {
                if (p && p.indices) {
                    list.push({
                        'mode': p.mode,
                        'indices': p.indices._elements
                    });
                }
            })
        }

        var attr = obj._attributes || {};
        var vertex_data = attr.Vertex ? attr.Vertex._elements : (attr.position ? attr.position._elements : []);
        
        if (vertex_data.length === 0) {
            log.err(`parseobj found 0 vertices! Available attributes: ` + Object.keys(attr).join(', '));
        }

        return {
            vertex: vertex_data,
            normal: attr.Normal ? attr.Normal._elements : (attr.normal ? attr.normal._elements : []),
            uv: attr.TexCoord0 ? attr.TexCoord0._elements :
                attr.TexCoord1 ? attr.TexCoord1._elements :
                    attr.TexCoord2 ? attr.TexCoord2._elements :
                        attr.TexCoord3 ? attr.TexCoord3._elements :
                            attr.TexCoord4 ? attr.TexCoord4._elements :
                                attr.TexCoord5 ? attr.TexCoord5._elements :
                                    attr.TexCoord6 ? attr.TexCoord6._elements :
                                        attr.TexCoord7 ? attr.TexCoord7._elements :
                                            attr.TexCoord8 ? attr.TexCoord8._elements : [],
            primitives: list,
        };
    }

    var dosavefile = function (mdl) {
        var obj = mdl.obj;

        var strArr = [];
        strArr.push('mtllib ' + mdl.name + '.mtl\n');
        strArr.push('o ' + mdl.name + '\n');
        
        var v = obj.vertex;
        if (v) {
            for (var i = 0; i < v.length; i += 3) {
                strArr.push('v ' + v[i] + ' ' + v[i + 1] + ' ' + v[i + 2] + '\n');
            }
        }

        var vn = obj.normal;
        if (vn) {
            for (var i = 0; i < vn.length; i += 3) {
                strArr.push('vn ' + vn[i] + ' ' + vn[i + 1] + ' ' + vn[i + 2] + '\n');
            }
        }

        var vt = obj.uv;
        if (vt) {
            for (var i = 0; i < vt.length; i += 2) {
                strArr.push('vt ' + vt[i] + ' ' + vt[i + 1] + '\n');
            }
        }
        strArr.push('s on \n');

        var hasVn = vn && vn.length != 0;
        var hasVt = vt && vt.length != 0;

        for (var i = 0; i < obj.primitives.length; ++i) {
            var primitive = obj.primitives[i];
            if (primitive.mode == 4 || primitive.mode == 5) {
                var strip = (primitive.mode == 5);
                var indices = primitive.indices;
                for (var j = 0; j + 2 < indices.length; !strip ? j += 3 : j++) {
                    var order = [0, 1, 2];
                    if (strip && (j % 2 == 1)) {
                        order = [0, 2, 1];
                    }
                    var faceStr = 'f';
                    for (var k = 0; k < 3; ++k) {
                        var faceNum = indices[j + order[k]] + 1;
                        faceStr += ' ' + faceNum;
                        if (hasVn || hasVt) {
                            faceStr += '/';
                            if (hasVt) faceStr += faceNum;
                            if (hasVn) faceStr += '/' + faceNum;
                        }
                    }
                    strArr.push(faceStr + '\n');
                }
            }
            else {
                log.warn(`dosavefile: unknown primitive.mode=${primitive.mode} in ${mdl.name}`);
            }
        }

        strArr.push('\n');

        var objblob = new Blob([strArr.join('')], { type: 'text/plain' });
        // log.geo(`OBJ saved: ${mdl.name}.obj (${(objblob.size / 1024).toFixed(2)} KB)`);
        objects[mdl.name + ".obj"] = objblob;
    }

    window.attachbody = function (obj) {
        if (obj._faked != true && ((obj.stateset && obj.stateset._name) || obj._name || (obj._parents && obj._parents[0]._name))) {
            obj._faked = true;
            if (obj._name == "composer layer" || obj._name == "Ground - Geometry") return;
            window.allmodel.push(obj);
            var name = obj._name || (obj.stateset && obj.stateset._name) || (obj._parents && obj._parents[0]._name) || '?';
            checkReadyToShowButton();
        }
    }

    window.hook_test = function (e, idx) {
        log.info(`hook_test: idx=${idx}`);
        console.log(e);
    }

    window.drawhookcanvas = function (e, imagemodel) {

        if ((e.width == 128 && e.height == 128) || (e.width == 32 && e.height == 32) || (e.width == 64 && e.height == 64)) {
            return e;
        }
        if (imagemodel) {
            var alpha = e.options.format;
            var filename_image = imagemodel.attributes.name;
            var uid = imagemodel.attributes.uid;
            var url_image = e.url;
            var max_size = 0;
            var obr = e;
            imagemodel.attributes.images.forEach(function (img) {
                var alpha_is_check = alpha == "A" ? img.options.format == alpha : true;

                var d = img.width;
                while (d % 2 == 0) {
                    d = d / 2;
                }

                var current_size = img.size || (img.width * img.height);
                if (current_size > max_size && alpha_is_check && d == 1) {
                    max_size = current_size;
                    url_image = img.url;
                    uid = img.uid;
                    obr = img;
                }
            });
            if (!saveimagecache2[url_image]) {
                textures_expected++;
                log.tex(`Registered texture #${textures_expected}: "${filename_image}" (${e.width}x${e.height}) url=${url_image}`);
                saveimage_to_list(url_image, filename_image);
            }

            return obr;
        }
        return e;
    }

    window.drawhookimg = function (gl, t) {
        var url = t[5].currentSrc;
        var width = t[5].width;
        var height = t[5].height;

        if (!saveimagecache2[url]) {
            return;
        }

        var data = new Uint8Array(width * height * 4);
        gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data);

        var halfHeight = height / 2 | 0;
        var bytesPerRow = width * 4;

        var temp = new Uint8Array(width * 4);
        for (var y = 0; y < halfHeight; ++y) {
            var topOffset = y * bytesPerRow;
            var bottomOffset = (height - y - 1) * bytesPerRow;

            temp.set(data.subarray(topOffset, topOffset + bytesPerRow));
            data.copyWithin(topOffset, bottomOffset, bottomOffset + bytesPerRow);
            data.set(temp, bottomOffset);
        }

        var canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        var context = canvas.getContext('2d');

        var imageData = context.createImageData(width, height);
        imageData.data.set(data);
        context.putImageData(imageData, 0, 0);

        var re = /(?:\.([^.]+))?$/;
        var ext = re.exec(saveimagecache2[url].name)[1];
        var name = saveimagecache2[url].name + ".png";

        if (ext == "png" || ext == "jpg" || ext == "jpeg") {
            var ret = saveimagecache2[url].name.replace('.' + ext, '');
            name = ret + ".png";
        }

        canvas.toBlob(function (blob) {
            objects[name] = blob;
            textures_saved++;
            log.tex(`Texture saved [${textures_saved}/${textures_expected}]: "${name}" (${(blob.size / 1024).toFixed(1)} KB, ${width}x${height})`);
            checkReadyToShowButton();
        }, "image/png");
    }

})();

(() => {
    "use strict";
    const Event = class {
        constructor(script, target) {
            this.script = script;
            this.target = target;

            this._cancel = false;
            this._replace = null;
            this._stop = false;
        }

        preventDefault() {
            this._cancel = true;
        }
        stopPropagation() {
            this._stop = true;
        }
        replacePayload(payload) {
            this._replace = payload;
        }
    };

    let callbacks = [];
    window.addBeforeScriptExecuteListener = (f) => {
        if (typeof f !== "function") {
            throw new Error("Event handler must be a function.");
        }
        callbacks.push(f);
    };
    window.removeBeforeScriptExecuteListener = (f) => {
        let i = callbacks.length;
        while (i--) {
            if (callbacks[i] === f) {
                callbacks.splice(i, 1);
            }
        }
    };

    const dispatch = (script, target) => {
        if (script.tagName !== "SCRIPT") {
            return;
        }

        const e = new Event(script, target);

        if (typeof window.onbeforescriptexecute === "function") {
            try {
                window.onbeforescriptexecute(e);
            } catch (err) {
                console.error(err);
            }
        }

        for (const func of callbacks) {
            if (e._stop) {
                break;
            }
            try {
                func(e);
            } catch (err) {
                console.error(err);
            }
        }

        if (e._cancel) {
            script.textContent = "";
            script.remove();
        } else if (typeof e._replace === "string") {
            script.textContent = e._replace;
        }
    };
    const observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
            for (const n of m.addedNodes) {
                dispatch(n, m.target);
            }
        }
    });
    observer.observe(document, {
        childList: true,
        subtree: true,
    });
})();

(() => {
    "use strict";

    window.onbeforescriptexecute = (e) => {
        var links_as_arr = Array.from(e.target.childNodes);

        links_as_arr.forEach(function (srimgc) {
            if (srimgc instanceof HTMLScriptElement) {
                if (srimgc.src.indexOf("web/dist/") >= 0 || srimgc.src.indexOf("standaloneViewer") >= 0) {
                    e.preventDefault();
                    e.stopPropagation();
                    var req = new XMLHttpRequest();
                    req.open('GET', srimgc.src, false);
                    req.send('');
                    var jstext = req.responseText;
                    var ret = func_renderInto1.exec(jstext);

                    if (ret) {
                        var index = ret.index + ret[0].length;
                        var head = jstext.slice(0, index);
                        var tail = jstext.slice(index);
                        jstext = head + ",i" + tail;
                        log.inject('patch_0 successfully injected → ' + srimgc.src);
                    }

                    ret = func_renderInto2.exec(jstext);

                    if (ret) {
                        var index = ret.index + ret[0].length;
                        var head = jstext.slice(0, index);
                        var tail = jstext.slice(index);
                        jstext = head + ",image_data" + tail;
                        log.inject('patch_1 successfully injected → ' + srimgc.src);
                        if (!func_renderInto1.exec(jstext))
                            log.warn('patch_0 failed in ' + srimgc.src);
                    }

                    ret = fund_drawArrays.exec(jstext);

                    if (ret) {
                        var index = ret.index + ret[0].length;
                        var head = jstext.slice(0, index);
                        var tail = jstext.slice(index);
                        jstext = head + ",window.drawhookimg(t,image_data)" + tail;
                        log.inject('patch_2 successfully injected → ' + srimgc.src);
                    }

                    ret = func_getResourceImage.exec(jstext);

                    if (ret) {
                        var index = ret.index + ret[0].length;
                        var head = jstext.slice(0, index);
                        var tail = jstext.slice(index);
                        jstext = head + "e = window.drawhookcanvas(e,this._imageModel);" + tail;
                        log.inject('patch_3 successfully injected → ' + srimgc.src);
                    }

                    ret = func_drawGeometry.exec(jstext);

                    if (ret) {
                        var index1 = ret.index + ret[1].length;
                        var head1 = jstext.slice(0, index1);
                        var tail1 = jstext.slice(index1);
                        jstext = head1 + ";window.attachbody(t);" + tail1;
                        log.inject('patch_4 successfully injected → ' + srimgc.src);
                    }

                    var obj = document.createElement('script');
                    obj.type = "text/javascript";
                    obj.text = jstext;
                    document.getElementsByTagName('head')[0].appendChild(obj);
                }
            }
        });
    };
})();