import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import gsap from 'gsap';
import { AppMode, GestureType, PhotoData } from '../types';
import { COLORS, CONFIG } from '../constants';

interface ExperienceProps {
  mode: AppMode;
  mousePosition: { x: number, y: number };
  uploadedPhoto: string | null;
  onPhotoAdded: () => void;
}

const Experience: React.FC<ExperienceProps> = ({ mode, mousePosition, uploadedPhoto, onPhotoAdded }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const composerRef = useRef<EffectComposer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  
  // Particle Systems Refs
  const instancedMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const dummyRef = useRef(new THREE.Object3D());
  const particlesDataRef = useRef<{ position: THREE.Vector3, target: THREE.Vector3, scale: number }[]>([]);
  
  // Photos
  const photosGroupRef = useRef<THREE.Group | null>(null);
  const photosRef = useRef<PhotoData[]>([]);

  // State for initial load
  const [isReady, setIsReady] = useState(false);

  // Initialize Scene
  useEffect(() => {
    if (!mountRef.current) return;

    // SCENE
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x000000, 0.002);
    sceneRef.current = scene;

    // CAMERA
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 10, 60);
    cameraRef.current = camera;

    // RENDERER
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    mountRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // POST PROCESSING
    const renderScene = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      CONFIG.BLOOM_STRENGTH,
      CONFIG.BLOOM_RADIUS,
      CONFIG.BLOOM_THRESHOLD
    );
    const outputPass = new OutputPass();

    const composer = new EffectComposer(renderer);
    composer.addPass(renderScene);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
    composerRef.current = composer;

    // CONTROLS
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 100;
    controls.minDistance = 5;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.5;
    controlsRef.current = controls;

    // LIGHTS
    const ambientLight = new THREE.AmbientLight(COLORS.WARM_WHITE, 0.5);
    scene.add(ambientLight);

    const spotLight = new THREE.SpotLight(COLORS.GOLD, 50);
    spotLight.position.set(20, 50, 20);
    spotLight.angle = Math.PI / 4;
    spotLight.penumbra = 0.5;
    spotLight.decay = 1.5;
    spotLight.distance = 200;
    scene.add(spotLight);

    const redLight = new THREE.PointLight(COLORS.CRIMSON, 20, 50);
    redLight.position.set(-20, 10, -10);
    scene.add(redLight);

    // PARTICLES GENERATION
    const geometry = new THREE.SphereGeometry(0.5, 8, 8); // Base geometry
    const material = new THREE.MeshStandardMaterial({
      color: COLORS.GOLD,
      roughness: 0.1,
      metalness: 0.9,
      emissive: COLORS.GOLD,
      emissiveIntensity: 0.2
    });

    const instancedMesh = new THREE.InstancedMesh(geometry, material, CONFIG.PARTICLE_COUNT);
    scene.add(instancedMesh);
    instancedMeshRef.current = instancedMesh;

    // Initialize Particle Data
    const particles = [];
    const color = new THREE.Color();
    const pPalette = [COLORS.GOLD, COLORS.DEEP_GREEN, COLORS.CRIMSON, COLORS.WHITE];

    for (let i = 0; i < CONFIG.PARTICLE_COUNT; i++) {
      // Random starting positions (SCATTER style)
      const x = (Math.random() - 0.5) * CONFIG.SCATTER_RADIUS * 2;
      const y = (Math.random() - 0.5) * CONFIG.SCATTER_RADIUS * 2;
      const z = (Math.random() - 0.5) * CONFIG.SCATTER_RADIUS * 2;
      
      const scale = Math.random() * 0.8 + 0.2;
      
      particles.push({
        position: new THREE.Vector3(x, y, z),
        target: new THREE.Vector3(x, y, z),
        scale: scale,
      });

      // Set initial matrix
      dummyRef.current.position.set(x, y, z);
      dummyRef.current.scale.set(scale, scale, scale);
      dummyRef.current.updateMatrix();
      instancedMesh.setMatrixAt(i, dummyRef.current.matrix);

      // Set random color
      color.setHex(pPalette[Math.floor(Math.random() * pPalette.length)]);
      instancedMesh.setColorAt(i, color);
    }
    instancedMesh.instanceMatrix.needsUpdate = true;
    instancedMesh.instanceColor!.needsUpdate = true; // Non-null assertion for TS
    particlesDataRef.current = particles;

    // PHOTO GROUP
    const photoGroup = new THREE.Group();
    scene.add(photoGroup);
    photosGroupRef.current = photoGroup;

    setIsReady(true);

    // ANIMATION LOOP
    const clock = new THREE.Clock();
    const animate = () => {
      requestAnimationFrame(animate);

      const delta = clock.getDelta();
      
      // Update Particles
      if (instancedMeshRef.current && particlesDataRef.current.length > 0) {
        particlesDataRef.current.forEach((particle, i) => {
          // Lerp current position to target
          particle.position.lerp(particle.target, delta * 2.0); // Smooth movement
          
          dummyRef.current.position.copy(particle.position);
          dummyRef.current.scale.setScalar(particle.scale);
          
          // Add subtle floating noise
          const time = clock.getElapsedTime();
          dummyRef.current.position.y += Math.sin(time + i) * 0.02;

          dummyRef.current.updateMatrix();
          instancedMeshRef.current!.setMatrixAt(i, dummyRef.current.matrix);
        });
        instancedMeshRef.current.instanceMatrix.needsUpdate = true;
      }

      controls.update();
      composer.render();
    };
    animate();

    // RESIZE HANDLER
    const handleResize = () => {
      if (!cameraRef.current || !rendererRef.current || !composerRef.current) return;
      
      cameraRef.current.aspect = window.innerWidth / window.innerHeight;
      cameraRef.current.updateProjectionMatrix();
      
      rendererRef.current.setSize(window.innerWidth, window.innerHeight);
      composerRef.current.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (mountRef.current && rendererRef.current) {
        mountRef.current.removeChild(rendererRef.current.domElement);
      }
      renderer.dispose();
      // Dispose other resources as needed
    };
  }, []);


  // --- LOGIC: MODE SWITCHING ---
  useEffect(() => {
    if (!particlesDataRef.current.length) return;

    const particles = particlesDataRef.current;

    if (mode === AppMode.TREE) {
      // Calculate Spiral positions
      const count = CONFIG.PARTICLE_COUNT;
      const height = CONFIG.TREE_HEIGHT;
      const radius = CONFIG.TREE_RADIUS;

      particles.forEach((p, i) => {
        const y = (i / count) * height - (height / 2); // -20 to 20
        const progress = (y + height / 2) / height; // 0 to 1
        const currentRadius = radius * (1 - progress);
        const angle = i * 0.5; // Spiral tightness

        const x = Math.cos(angle) * currentRadius;
        const z = Math.sin(angle) * currentRadius;

        p.target.set(x, y + 5, z); // Lift tree up slightly
      });
      
      if (controlsRef.current) {
         controlsRef.current.autoRotate = true;
         controlsRef.current.autoRotateSpeed = 2.0;
      }

    } else if (mode === AppMode.SCATTER) {
      // Explosion logic
      particles.forEach((p, i) => {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos((Math.random() * 2) - 1);
        const r = Math.cbrt(Math.random()) * CONFIG.SCATTER_RADIUS;

        const x = r * Math.sin(phi) * Math.cos(theta);
        const y = r * Math.sin(phi) * Math.sin(theta);
        const z = r * Math.cos(phi);

        p.target.set(x, y, z);
      });

      if (controlsRef.current) {
        controlsRef.current.autoRotate = true;
        controlsRef.current.autoRotateSpeed = 0.5;
        // Reset camera zoom smoothly? handled by user or default controls
      }
    } else if (mode === AppMode.FOCUS) {
      // Focus logic - Handled by camera mostly, but particles can freeze or drift slowly
      // Let's make particles drift outwards slightly to clear view
      particles.forEach((p) => {
        p.target.multiplyScalar(1.1);
      });

      if (controlsRef.current) {
        controlsRef.current.autoRotate = false;
        // Logic to move camera to a photo happens below
      }
    }

  }, [mode]);

  // --- LOGIC: CAMERA PARALLAX & HAND INTERACTION ---
  useEffect(() => {
    if (sceneRef.current) {
      // Gentle rotation based on hand centroid
      // mousePosition is -1 to 1
      gsap.to(sceneRef.current.rotation, {
        y: mousePosition.x * 0.5,
        x: mousePosition.y * 0.2,
        duration: 1,
        ease: 'power2.out'
      });
    }
  }, [mousePosition]);

  // --- LOGIC: PHOTO UPLOAD ---
  useEffect(() => {
    if (uploadedPhoto && photosGroupRef.current && sceneRef.current) {
      // Load texture
      const loader = new THREE.TextureLoader();
      loader.load(uploadedPhoto, (tex) => {
        // Create Frame Texture (Canvas)
        const frameCanvas = document.createElement('canvas');
        frameCanvas.width = 512;
        frameCanvas.height = 512;
        const ctx = frameCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#d4af37';
          ctx.fillRect(0, 0, 512, 512);
          ctx.clearRect(20, 20, 472, 472); // Cutout
        }
        const frameTex = new THREE.CanvasTexture(frameCanvas);

        // Photo Mesh
        const geometry = new THREE.PlaneGeometry(5, 5);
        const material = new THREE.MeshStandardMaterial({ 
          map: tex, 
          side: THREE.DoubleSide,
          roughness: 0.4,
          metalness: 0.2
        });
        
        // Frame Mesh (slightly larger)
        const frameGeo = new THREE.PlaneGeometry(5.5, 5.5);
        const frameMat = new THREE.MeshStandardMaterial({
          map: frameTex,
          color: COLORS.GOLD,
          metalness: 1.0,
          roughness: 0.1,
          transparent: true,
          side: THREE.DoubleSide
        });

        const photoMesh = new THREE.Mesh(geometry, material);
        const frameMesh = new THREE.Mesh(frameGeo, frameMat);
        frameMesh.position.z = -0.01; // Behind slightly? No, frame is around. 
        // Actually frame texture is a border. Let's put it slightly in front or same plane with depth write off?
        // Simpler: Just put frame behind and scale it up.
        frameMesh.position.z = -0.1;

        const group = new THREE.Group();
        group.add(photoMesh);
        group.add(frameMesh);

        // Random position in the cloud
        const r = 15;
        const theta = Math.random() * Math.PI * 2;
        const y = (Math.random() - 0.5) * 20;
        group.position.set(
          r * Math.cos(theta),
          y,
          r * Math.sin(theta)
        );
        
        group.lookAt(0,0,0); // Look at center

        photosGroupRef.current?.add(group);
        onPhotoAdded(); // Reset trigger

        // Animation: Scale up
        group.scale.set(0,0,0);
        gsap.to(group.scale, { x: 1, y: 1, z: 1, duration: 1, ease: 'back.out' });
        
        // Save ref
        photosRef.current.push({
          id: Math.random().toString(),
          url: uploadedPhoto,
          position: [group.position.x, group.position.y, group.position.z],
          rotation: [group.rotation.x, group.rotation.y, group.rotation.z]
        });

        // Trigger FOCUS on this new memory
        if (cameraRef.current && controlsRef.current) {
            const targetPos = group.position.clone().multiplyScalar(1.5); // Move camera in front
            gsap.to(cameraRef.current.position, {
                x: targetPos.x,
                y: targetPos.y,
                z: targetPos.z,
                duration: 2,
                ease: 'power3.inOut',
                onUpdate: () => controlsRef.current?.update()
            });
            controlsRef.current.target.copy(group.position);
        }
      });
    }
  }, [uploadedPhoto, onPhotoAdded]);

  return <div ref={mountRef} className="absolute inset-0 z-0" />;
};

export default Experience;
