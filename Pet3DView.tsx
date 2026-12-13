import React, { useRef, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

interface Props {
  palette: { body: string; accent: string; eyes: string };
  mood: 'idle' | 'happy' | 'sad' | 'sleep';
  glbUrl?: string;
}

export function PastelPet3DView({ palette, mood, glbUrl = '' }: Props) {
  const webRef = useRef<WebView>(null);

  useEffect(() => {
    const js = `
      if (window.petApp) {
        window.petApp.setPalette(${JSON.stringify(palette)});
        window.petApp.setMood(${JSON.stringify(mood)});
      }
      true;
    `;
    webRef.current?.injectJavaScript(js);
  }, [palette, mood]);

  const html = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
    <style>body { margin: 0; overflow: hidden; background: #FFF8FB; } canvas { width: 100vw; height: 100vh; display: block; }</style>
    <script type="importmap">
      { "imports": { "three": "https://unpkg.com/three@0.169.0/build/three.module.js", "three/addons/": "https://unpkg.com/three@0.169.0/examples/jsm/" } }
    </script>
  </head>
  <body>
    <script type="module">
      import * as THREE from 'three';
      import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#FFF8FB');
      const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
      camera.position.set(0, 1.3, 3.4);

      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      document.body.appendChild(renderer.domElement);

      scene.add(new THREE.HemisphereLight('#FFFFFF', '#FFD1DC', 1.4));
      const dir = new THREE.DirectionalLight('#FFF5E4', 1.1);
      dir.position.set(2, 4, 3);
      scene.add(dir);

      const group = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: '${palette.body}', roughness: 0.45 });
      const accentMat = new THREE.MeshStandardMaterial({ color: '${palette.accent}', roughness: 0.45 });
      const eyeMat = new THREE.MeshStandardMaterial({ color: '${palette.eyes}' });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.85, 32, 32), bodyMat);
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.58, 20), accentMat);
      earL.position.set(-0.44, 0.92, 0); earL.rotation.z = 0.25;
      const earR = earL.clone();
      earR.position.set(0.44, 0.92, 0); earR.rotation.z = -0.25;

      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), eyeMat);
      eyeL.position.set(-0.28, 0.15, 0.78);
      const eyeR = eyeL.clone();
      eyeR.position.set(0.28, 0.15, 0.78);

      group.add(body, earL, earR, eyeL, eyeR);
      scene.add(group);

      let currentMood = '${mood}';
      const clock = new THREE.Clock();

      window.petApp = {
        setMood(m) { currentMood = m; },
        setPalette(p) {
          bodyMat.color.set(p.body);
          accentMat.color.set(p.accent);
          eyeMat.color.set(p.eyes);
        }
      };

      const glb = ${JSON.stringify(glbUrl)};
      if (glb) {
        new GLTFLoader().load(glb, (gltf) => {
          scene.remove(group);
          scene.add(gltf.scene);
        });
      }

      function animate() {
        requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        if (currentMood === 'happy') {
          group.position.y = Math.abs(Math.sin(t * 7)) * 0.32;
        } else if (currentMood === 'sad') {
          group.position.y = -0.15;
          group.rotation.z = Math.sin(t * 2) * 0.05;
        } else if (currentMood === 'sleep') {
          group.scale.set(1.06, 0.92, 1.06);
        } else {
          group.scale.set(1, 1, 1);
          group.rotation.z = 0;
          group.position.y = Math.sin(t * 2.5) * 0.08;
        }
        renderer.render(scene, camera);
      }
      animate();
    </script>
  </body>
  </html>`;

  return (
    <View style={styles.box}>
      <WebView ref={webRef} originWhitelist={['*']} source={{ html }} scrollEnabled={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { height: 260, width: '100%', borderRadius: 24, overflow: 'hidden', backgroundColor: '#FFF8FB' },
});
