/* Adapt the bundled dddice 0.21.8 play area without changing the camera. */
(() => {
  window.configureKniffelRollArea = (renderer, initialSettings) => {
    let settings = structuredClone(initialSettings);
    // Translate the original full-size board; preserve the native throw path.
    const resize = renderer.physics.resize.bind(renderer.physics);
    renderer.physics.resize = (width, depth) => {
      resize(width, depth);
      renderer.physics.walls.forEach(wall => {
        wall.position.x += settings.area.x;
        wall.position.z += settings.area.z;
        wall.aabbNeedsUpdate = true;
      });
      renderer.physics.physics.broadphase.dirty = true;
    };
    renderer.physics.resize(renderer.boardWidth(), renderer.boardHeight());

    // The SDK creates every die at the origin before setting its throw position.
    // Translate that initial throw exactly once; all subsequent motion is native.
    const createDie = renderer.createDie.bind(renderer);
    renderer.createDie = (...args) => {
      const die = createDie(...args);
      if (!die) return die;
      const updateBody = die.updateBodyFromMesh.bind(die);
      let initialThrow = true;
      die.updateBodyFromMesh = (...args) => {
        if (initialThrow) {
          const position = die.getObject().position;
          position.x += settings.area.x;
          position.z += settings.area.z;
          initialThrow = false;
        }
        return updateBody(...args);
      };
      return die;
    };
    const light = renderer.scene.getObjectByName("light");
    const ground = renderer.scene.children.find(object => object.material?.isShadowMaterial);
    const apply = value => {
      settings = structuredClone(value);
      renderer.physics.resize(renderer.boardWidth(), renderer.boardHeight());
      const angle = settings.throw.angle * Math.PI / 180;
      renderer.config.dice.throw.speedHor = settings.throw.power * Math.cos(angle);
      renderer.config.dice.throw.speedVert = settings.throw.power * Math.sin(angle);
      if (light && ground) {
        const azimuth = settings.shadow.azimuth * Math.PI / 180;
        light.position.set(settings.area.x + Math.sin(azimuth) * Math.sqrt(200), 50,
          settings.area.z + Math.cos(azimuth) * Math.sqrt(200));
        if (!light.target.parent) renderer.scene.add(light.target);
        light.target.position.set(settings.area.x, 0, settings.area.z);
        light.target.updateMatrixWorld();
        light.castShadow = settings.shadow.enabled;
        light.shadow.radius = settings.shadow.softness;
        const reach = Math.max(renderer.boardWidth(), renderer.boardHeight()) * .75 + 2;
        Object.assign(light.shadow.camera, {left: -reach, right: reach, top: reach, bottom: -reach});
        light.shadow.camera.updateProjectionMatrix();
        ground.visible = settings.shadow.enabled;
        ground.material.opacity = settings.shadow.strength;
        // PCF uses radius; the SDK's former PCFSoft mode ignores that control.
        renderer.renderer.shadowMap.type = 1;
        renderer.renderer.shadowMap.needsUpdate = true;
      }
    };
    apply(settings);
    return {apply, snapshot: () => structuredClone(settings)};
  };
})();
