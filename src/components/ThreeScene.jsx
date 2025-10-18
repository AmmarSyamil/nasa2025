// components/ThreeScene.jsx
"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import Stats from "three/examples/jsm/libs/stats.module.js";

export default function ThreeScene({
  modelUrl = "/models/gltf/LittlestTokyo.glb",
  backgroundColor = 0xbfe3dd,
}) {
  const containerRef = useRef(null);
  const mixerRef = useRef(null);
  const rendererRef = useRef(null);
  const pmremGeneratorRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio || 1);
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // PMREM for environment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    pmremGeneratorRef.current = pmremGenerator;

    // Scene & Camera
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(backgroundColor);

    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / container.clientHeight,
      1,
      100
    );
    camera.position.set(5, 2, 8);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.5, 0);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.update();

    // Environment
    scene.environment = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04
    ).texture;

    // Stats
    const stats = new Stats();
    stats.dom.style.position = "absolute";
    stats.dom.style.top = "0";
    stats.dom.style.left = "0";
    container.appendChild(stats.dom);

    // Loaders (DRACO + GLTF)
    const dracoLoader = new DRACOLoader();
    // NOTE: If you host DRACO decoder files, set the path accordingly.
    // For example: dracoLoader.setDecoderPath('/draco/');
    // If you bundle draco, adjust as needed. Leaving default may require local decoder files.
    dracoLoader.setDecoderPath("/jsm/libs/draco/gltf/");

    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);

    // Clock and animation mixer
    const clock = new THREE.Clock();

    loader.load(
      modelUrl,
      (gltf) => {
        const model = gltf.scene;
        model.position.set(1, 1, 0);
        model.scale.set(0.01, 0.01, 0.01);
        scene.add(model);

        if (gltf.animations && gltf.animations.length) {
          const mixer = new THREE.AnimationMixer(model);
          mixer.clipAction(gltf.animations[0]).play();
          mixerRef.current = mixer;
        }
      },
      undefined,
      (err) => {
        // keep console error as in original
        // eslint-disable-next-line no-console
        console.error("GLTF load error:", err);
      }
    );

    // Resize handler
    const onResize = () => {
      if (!container) return;
      const width = container.clientWidth;
      const height = container.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    window.addEventListener("resize", onResize, { passive: true });

    // Animation loop (use RAF so we can cancel on unmount)
    const animate = () => {
      rafRef.current = requestAnimationFrame(animate);
      const delta = clock.getDelta();

      if (mixerRef.current) mixerRef.current.update(delta);
      controls.update();
      stats.update();
      renderer.render(scene, camera);
    };
    animate();

    // Cleanup on unmount
    return () => {
      // cancel RAF
      if (rafRef.current) cancelAnimationFrame(rafRef.current);

      // stop any running mixer actions
      if (mixerRef.current) {
        mixerRef.current.stopAllAction();
        mixerRef.current.uncacheRoot(mixerRef.current.getRoot ? mixerRef.current.getRoot() : null);
        mixerRef.current = null;
      }

      // dispose loaders
      dracoLoader.dispose();

      // dispose renderer and PMREM
      try {
        pmremGenerator.dispose();
        renderer.dispose();
      } catch (e) {
        // eslint-disable-next-line no-console
        console.warn("dispose error:", e);
      }

      // remove stats dom
      if (stats && stats.dom && stats.dom.parentNode) stats.dom.parentNode.removeChild(stats.dom);

      // remove renderer DOM
      if (renderer && renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }

      window.removeEventListener("resize", onResize);
    };
  }, [modelUrl, backgroundColor]);

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: "100vh",
        position: "relative",
        overflow: "hidden",
      }}
    />
  );
}
