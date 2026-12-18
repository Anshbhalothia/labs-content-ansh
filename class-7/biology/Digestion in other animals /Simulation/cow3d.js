/* Cow digestive organs loader. All anatomical anchors are read from the supplied GLB scene nodes. */
(function () {
  'use strict';

  window.Cow3D = function (T, opts) {
    opts = opts || {};
    var root = new T.Group();
    var meshes = [];
    var env = opts.env || null;
    var baseOpacity = opts.opacity == null ? 0.94 : opts.opacity;
    var files = opts.files || ['./cow_digestive_system_final.glb'];
    var targetSize = opts.size || 0.56;
    var offset = opts.offset || [0.04, -0.01, 0];
    var empty = new T.Group();
    root.add(empty);

    function anchorAt(p) {
      var a = new T.Object3D();
      a.position.copy(p);
      root.add(a);
      return a;
    }
    function findNode(model, test) {
      var found = null;
      model.traverse(function (o) { if (!found && test(String(o.name || '').toLowerCase())) found = o; });
      return found;
    }
    function boxFor(node) {
      var b = new T.Box3();
      var invRoot = root.matrixWorld.clone().invert();
      node.updateMatrixWorld(true);
      node.traverse(function (mesh) {
        if (!mesh.isMesh || !mesh.geometry) return;
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        var bb = mesh.geometry.boundingBox;
        var localMatrix = invRoot.clone().multiply(mesh.matrixWorld);
        for (var ix = 0; ix < 2; ix++) for (var iy = 0; iy < 2; iy++) for (var iz = 0; iz < 2; iz++) {
          var corner = new T.Vector3(ix ? bb.max.x : bb.min.x, iy ? bb.max.y : bb.min.y, iz ? bb.max.z : bb.min.z);
          corner.applyMatrix4(localMatrix); b.expandByPoint(corner);
        }
      });
      var c = b.getCenter(new T.Vector3());
      return { box: b, center: c, min: b.min.clone(), max: b.max.clone(), size: b.getSize(new T.Vector3()) };
    }
    function setPart(parts, key, data) {
      parts[key] = anchorAt(data.center);
      parts[key].userData.bounds = data;
    }

    root.parts = {};
    root.setOpacity = function (op) {
      meshes.forEach(function (mesh) {
        (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(function (m) {
          m.transparent = op < 1; m.opacity = op; m.depthWrite = op >= 1; m.needsUpdate = true;
        });
      });
    };

    function loadAt(index, tries) {
      tries = tries || 0;
      var Loader = window.GLTFLoader || (window.THREE && window.THREE.GLTFLoader);
      if (!Loader) { if (tries < 120) setTimeout(function () { loadAt(index, tries + 1); }, 80); return; }
      if (index >= files.length) return;
      new Loader().load(files[index], function (gltf) {
        var model = gltf.scene;
        model.updateMatrixWorld(true);
        var b0 = new T.Box3().setFromObject(model);
        var s0 = b0.getSize(new T.Vector3());
        var maxDim = Math.max(s0.x, s0.y, s0.z) || 1;
        model.scale.setScalar(targetSize / maxDim);
        model.updateMatrixWorld(true);
        var b1 = new T.Box3().setFromObject(model);
        var center = b1.getCenter(new T.Vector3());
        model.position.sub(center);
        model.position.add(new T.Vector3(offset[0], offset[1], offset[2]));
        root.add(model);
        root.remove(empty);
        root.updateMatrixWorld(true);

        meshes = [];
        model.traverse(function (child) {
          if (!child.isMesh) return;
          var wasArray = Array.isArray(child.material);
          var mats = wasArray ? child.material : [child.material];
          var cloned = mats.map(function (source) {
            var m = source.clone();
            if (env) { m.envMap = env; m.envMapIntensity = 0.7; }
            m.roughness = Math.max(m.roughness || 0.5, 0.45);
            m.transparent = baseOpacity < 1;
            m.opacity = baseOpacity;
            m.depthWrite = baseOpacity >= 1;
            m.side = T.DoubleSide;
            m.needsUpdate = true;
            return m;
          });
          child.material = wasArray ? cloned : cloned[0];
          child.renderOrder = 2;
          meshes.push(child);
        });

        // Semantic parent nodes are present in the supplied GLB. Use their transformed bounds,
        // not guessed coordinates, as the source of all organ labels and food waypoints.
        var stomachNode = findNode(model, function (n) { return n.indexOf('stomach_0') >= 0; });
        var omasumNode = findNode(model, function (n) { return n.indexOf('omasum_3') >= 0; });
        var abomasumNode = findNode(model, function (n) { return n.indexOf('abosmasum_1') >= 0; });
        var intestineNode = findNode(model, function (n) { return n.indexOf('intestine_2') >= 0; });
        var stomach = stomachNode ? boxFor(stomachNode) : null;
        var omasum = omasumNode ? boxFor(omasumNode) : null;
        var abomasum = abomasumNode ? boxFor(abomasumNode) : null;
        var intestine = intestineNode ? boxFor(intestineNode) : null;

        var whole = boxFor(model);
        var mouth = new T.Vector3(whole.min.x - 0.018, whole.max.y * 0.62, (whole.min.z + whole.max.z) * 0.5);
        var pipe = new T.Vector3(
          stomach ? stomach.min.x + stomach.size.x * 0.16 : mouth.x + 0.07,
          stomach ? stomach.center.y + stomach.size.y * 0.36 : mouth.y - 0.05,
          stomach ? stomach.center.z + stomach.size.z * 0.18 : mouth.z
        );
        root.parts.mouth = anchorAt(mouth);
        root.parts.foodPipe = anchorAt(pipe);
        if (stomach) setPart(root.parts, 'rumen', stomach);
        if (omasum) setPart(root.parts, 'omasum', omasum);
        if (abomasum) setPart(root.parts, 'abomasum', abomasum);
        if (intestine) {
          setPart(root.parts, 'intestine', intestine);
          root.parts.intestineStart = anchorAt(new T.Vector3(intestine.min.x + intestine.size.x * 0.04, intestine.center.y, intestine.center.z));
          root.parts.intestineEnd = anchorAt(new T.Vector3(intestine.max.x - intestine.size.x * 0.03, intestine.center.y, intestine.center.z));
        }
        // The supplied GLB has one combined stomach mesh; reticulum is not a separate mesh.
        if (stomach) root.parts.reticulum = anchorAt(new T.Vector3(
          stomach.center.x - stomach.size.x * 0.18,
          stomach.center.y + stomach.size.y * 0.12,
          stomach.center.z + stomach.size.z * 0.08
        ));
        root.model = model;
        root.organBounds = { stomach: stomach, omasum: omasum, abomasum: abomasum, intestine: intestine, whole: whole };
        root.ready = true;
        if (typeof opts.onLoad === 'function') opts.onLoad(model, root);
      }, undefined, function () { loadAt(index + 1, 0); });
    }
    loadAt(0);
    return root;
  };
})();
