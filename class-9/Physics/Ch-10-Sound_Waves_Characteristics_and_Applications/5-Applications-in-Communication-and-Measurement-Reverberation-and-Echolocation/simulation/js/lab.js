/* Reverberation and Echolocation. Needs three.js r128 (three.min.js). Includes the three.js r128 OrbitControls add-on (MIT). */
/* ===== lib/OrbitControls ===== */
( function () {

	// Unlike TrackballControls, it maintains the "up" direction object.up (+Y by default).
	//
	//    Orbit - left mouse / touch: one-finger move
	//    Zoom - middle mouse, or mousewheel / touch: two-finger spread or squish
	//    Pan - right mouse, or left mouse + ctrl/meta/shiftKey, or arrow keys / touch: two-finger move

	const _changeEvent = {
		type: 'change'
	};
	const _startEvent = {
		type: 'start'
	};
	const _endEvent = {
		type: 'end'
	};

	class OrbitControls extends THREE.EventDispatcher {

		constructor( object, domElement ) {

			super();
			if ( domElement === undefined ) console.warn( 'THREE.OrbitControls: The second parameter "domElement" is now mandatory.' );
			if ( domElement === document ) console.error( 'THREE.OrbitControls: "document" should not be used as the target "domElement". Please use "renderer.domElement" instead.' );
			this.object = object;
			this.domElement = domElement; // Set to false to disable this control

			this.enabled = true; // "target" sets the location of focus, where the object orbits around

			this.target = new THREE.Vector3(); // How far you can dolly in and out ( PerspectiveCamera only )

			this.minDistance = 0;
			this.maxDistance = Infinity; // How far you can zoom in and out ( OrthographicCamera only )

			this.minZoom = 0;
			this.maxZoom = Infinity; // How far you can orbit vertically, upper and lower limits.
			// Range is 0 to Math.PI radians.

			this.minPolarAngle = 0; // radians

			this.maxPolarAngle = Math.PI; // radians
			// How far you can orbit horizontally, upper and lower limits.
			// If set, the interval [ min, max ] must be a sub-interval of [ - 2 PI, 2 PI ], with ( max - min < 2 PI )

			this.minAzimuthAngle = - Infinity; // radians

			this.maxAzimuthAngle = Infinity; // radians
			// Set to true to enable damping (inertia)
			// If damping is enabled, you must call controls.update() in your animation loop

			this.enableDamping = false;
			this.dampingFactor = 0.05; // This option actually enables dollying in and out; left as "zoom" for backwards compatibility.
			// Set to false to disable zooming

			this.enableZoom = true;
			this.zoomSpeed = 1.0; // Set to false to disable rotating

			this.enableRotate = true;
			this.rotateSpeed = 1.0; // Set to false to disable panning

			this.enablePan = true;
			this.panSpeed = 1.0;
			this.screenSpacePanning = true; // if false, pan orthogonal to world-space direction camera.up

			this.keyPanSpeed = 7.0; // pixels moved per arrow key push
			// Set to true to automatically rotate around the target
			// If auto-rotate is enabled, you must call controls.update() in your animation loop

			this.autoRotate = false;
			this.autoRotateSpeed = 2.0; // 30 seconds per orbit when fps is 60
			// The four arrow keys

			this.keys = {
				LEFT: 'ArrowLeft',
				UP: 'ArrowUp',
				RIGHT: 'ArrowRight',
				BOTTOM: 'ArrowDown'
			}; // Mouse buttons

			this.mouseButtons = {
				LEFT: THREE.MOUSE.ROTATE,
				MIDDLE: THREE.MOUSE.DOLLY,
				RIGHT: THREE.MOUSE.PAN
			}; // Touch fingers

			this.touches = {
				ONE: THREE.TOUCH.ROTATE,
				TWO: THREE.TOUCH.DOLLY_PAN
			}; // for reset

			this.target0 = this.target.clone();
			this.position0 = this.object.position.clone();
			this.zoom0 = this.object.zoom; // the target DOM element for key events

			this._domElementKeyEvents = null; //
			// public methods
			//

			this.getPolarAngle = function () {

				return spherical.phi;

			};

			this.getAzimuthalAngle = function () {

				return spherical.theta;

			};

			this.listenToKeyEvents = function ( domElement ) {

				domElement.addEventListener( 'keydown', onKeyDown );
				this._domElementKeyEvents = domElement;

			};

			this.saveState = function () {

				scope.target0.copy( scope.target );
				scope.position0.copy( scope.object.position );
				scope.zoom0 = scope.object.zoom;

			};

			this.reset = function () {

				scope.target.copy( scope.target0 );
				scope.object.position.copy( scope.position0 );
				scope.object.zoom = scope.zoom0;
				scope.object.updateProjectionMatrix();
				scope.dispatchEvent( _changeEvent );
				scope.update();
				state = STATE.NONE;

			}; // this method is exposed, but perhaps it would be better if we can make it private...


			this.update = function () {

				const offset = new THREE.Vector3(); // so camera.up is the orbit axis

				const quat = new THREE.Quaternion().setFromUnitVectors( object.up, new THREE.Vector3( 0, 1, 0 ) );
				const quatInverse = quat.clone().invert();
				const lastPosition = new THREE.Vector3();
				const lastQuaternion = new THREE.Quaternion();
				const twoPI = 2 * Math.PI;
				return function update() {

					const position = scope.object.position;
					offset.copy( position ).sub( scope.target ); // rotate offset to "y-axis-is-up" space

					offset.applyQuaternion( quat ); // angle from z-axis around y-axis

					spherical.setFromVector3( offset );

					if ( scope.autoRotate && state === STATE.NONE ) {

						rotateLeft( getAutoRotationAngle() );

					}

					if ( scope.enableDamping ) {

						spherical.theta += sphericalDelta.theta * scope.dampingFactor;
						spherical.phi += sphericalDelta.phi * scope.dampingFactor;

					} else {

						spherical.theta += sphericalDelta.theta;
						spherical.phi += sphericalDelta.phi;

					} // restrict theta to be between desired limits


					let min = scope.minAzimuthAngle;
					let max = scope.maxAzimuthAngle;

					if ( isFinite( min ) && isFinite( max ) ) {

						if ( min < - Math.PI ) min += twoPI; else if ( min > Math.PI ) min -= twoPI;
						if ( max < - Math.PI ) max += twoPI; else if ( max > Math.PI ) max -= twoPI;

						if ( min <= max ) {

							spherical.theta = Math.max( min, Math.min( max, spherical.theta ) );

						} else {

							spherical.theta = spherical.theta > ( min + max ) / 2 ? Math.max( min, spherical.theta ) : Math.min( max, spherical.theta );

						}

					} // restrict phi to be between desired limits


					spherical.phi = Math.max( scope.minPolarAngle, Math.min( scope.maxPolarAngle, spherical.phi ) );
					spherical.makeSafe();
					spherical.radius *= scale; // restrict radius to be between desired limits

					spherical.radius = Math.max( scope.minDistance, Math.min( scope.maxDistance, spherical.radius ) ); // move target to panned location

					if ( scope.enableDamping === true ) {

						scope.target.addScaledVector( panOffset, scope.dampingFactor );

					} else {

						scope.target.add( panOffset );

					}

					offset.setFromSpherical( spherical ); // rotate offset back to "camera-up-vector-is-up" space

					offset.applyQuaternion( quatInverse );
					position.copy( scope.target ).add( offset );
					scope.object.lookAt( scope.target );

					if ( scope.enableDamping === true ) {

						sphericalDelta.theta *= 1 - scope.dampingFactor;
						sphericalDelta.phi *= 1 - scope.dampingFactor;
						panOffset.multiplyScalar( 1 - scope.dampingFactor );

					} else {

						sphericalDelta.set( 0, 0, 0 );
						panOffset.set( 0, 0, 0 );

					}

					scale = 1; // update condition is:
					// min(camera displacement, camera rotation in radians)^2 > EPS
					// using small-angle approximation cos(x/2) = 1 - x^2 / 8

					if ( zoomChanged || lastPosition.distanceToSquared( scope.object.position ) > EPS || 8 * ( 1 - lastQuaternion.dot( scope.object.quaternion ) ) > EPS ) {

						scope.dispatchEvent( _changeEvent );
						lastPosition.copy( scope.object.position );
						lastQuaternion.copy( scope.object.quaternion );
						zoomChanged = false;
						return true;

					}

					return false;

				};

			}();

			this.dispose = function () {

				scope.domElement.removeEventListener( 'contextmenu', onContextMenu );
				scope.domElement.removeEventListener( 'pointerdown', onPointerDown );
				scope.domElement.removeEventListener( 'wheel', onMouseWheel );
				scope.domElement.removeEventListener( 'touchstart', onTouchStart );
				scope.domElement.removeEventListener( 'touchend', onTouchEnd );
				scope.domElement.removeEventListener( 'touchmove', onTouchMove );
				scope.domElement.ownerDocument.removeEventListener( 'pointermove', onPointerMove );
				scope.domElement.ownerDocument.removeEventListener( 'pointerup', onPointerUp );

				if ( scope._domElementKeyEvents !== null ) {

					scope._domElementKeyEvents.removeEventListener( 'keydown', onKeyDown );

				} //scope.dispatchEvent( { type: 'dispose' } ); // should this be added here?

			}; //
			// internals
			//


			const scope = this;
			const STATE = {
				NONE: - 1,
				ROTATE: 0,
				DOLLY: 1,
				PAN: 2,
				TOUCH_ROTATE: 3,
				TOUCH_PAN: 4,
				TOUCH_DOLLY_PAN: 5,
				TOUCH_DOLLY_ROTATE: 6
			};
			let state = STATE.NONE;
			const EPS = 0.000001; // current position in spherical coordinates

			const spherical = new THREE.Spherical();
			const sphericalDelta = new THREE.Spherical();
			let scale = 1;
			const panOffset = new THREE.Vector3();
			let zoomChanged = false;
			const rotateStart = new THREE.Vector2();
			const rotateEnd = new THREE.Vector2();
			const rotateDelta = new THREE.Vector2();
			const panStart = new THREE.Vector2();
			const panEnd = new THREE.Vector2();
			const panDelta = new THREE.Vector2();
			const dollyStart = new THREE.Vector2();
			const dollyEnd = new THREE.Vector2();
			const dollyDelta = new THREE.Vector2();

			function getAutoRotationAngle() {

				return 2 * Math.PI / 60 / 60 * scope.autoRotateSpeed;

			}

			function getZoomScale() {

				return Math.pow( 0.95, scope.zoomSpeed );

			}

			function rotateLeft( angle ) {

				sphericalDelta.theta -= angle;

			}

			function rotateUp( angle ) {

				sphericalDelta.phi -= angle;

			}

			const panLeft = function () {

				const v = new THREE.Vector3();
				return function panLeft( distance, objectMatrix ) {

					v.setFromMatrixColumn( objectMatrix, 0 ); // get X column of objectMatrix

					v.multiplyScalar( - distance );
					panOffset.add( v );

				};

			}();

			const panUp = function () {

				const v = new THREE.Vector3();
				return function panUp( distance, objectMatrix ) {

					if ( scope.screenSpacePanning === true ) {

						v.setFromMatrixColumn( objectMatrix, 1 );

					} else {

						v.setFromMatrixColumn( objectMatrix, 0 );
						v.crossVectors( scope.object.up, v );

					}

					v.multiplyScalar( distance );
					panOffset.add( v );

				};

			}(); // deltaX and deltaY are in pixels; right and down are positive


			const pan = function () {

				const offset = new THREE.Vector3();
				return function pan( deltaX, deltaY ) {

					const element = scope.domElement;

					if ( scope.object.isPerspectiveCamera ) {

						// perspective
						const position = scope.object.position;
						offset.copy( position ).sub( scope.target );
						let targetDistance = offset.length(); // half of the fov is center to top of screen

						targetDistance *= Math.tan( scope.object.fov / 2 * Math.PI / 180.0 ); // we use only clientHeight here so aspect ratio does not distort speed

						panLeft( 2 * deltaX * targetDistance / element.clientHeight, scope.object.matrix );
						panUp( 2 * deltaY * targetDistance / element.clientHeight, scope.object.matrix );

					} else if ( scope.object.isOrthographicCamera ) {

						// orthographic
						panLeft( deltaX * ( scope.object.right - scope.object.left ) / scope.object.zoom / element.clientWidth, scope.object.matrix );
						panUp( deltaY * ( scope.object.top - scope.object.bottom ) / scope.object.zoom / element.clientHeight, scope.object.matrix );

					} else {

						// camera neither orthographic nor perspective
						console.warn( 'WARNING: OrbitControls.js encountered an unknown camera type - pan disabled.' );
						scope.enablePan = false;

					}

				};

			}();

			function dollyOut( dollyScale ) {

				if ( scope.object.isPerspectiveCamera ) {

					scale /= dollyScale;

				} else if ( scope.object.isOrthographicCamera ) {

					scope.object.zoom = Math.max( scope.minZoom, Math.min( scope.maxZoom, scope.object.zoom * dollyScale ) );
					scope.object.updateProjectionMatrix();
					zoomChanged = true;

				} else {

					console.warn( 'WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.' );
					scope.enableZoom = false;

				}

			}

			function dollyIn( dollyScale ) {

				if ( scope.object.isPerspectiveCamera ) {

					scale *= dollyScale;

				} else if ( scope.object.isOrthographicCamera ) {

					scope.object.zoom = Math.max( scope.minZoom, Math.min( scope.maxZoom, scope.object.zoom / dollyScale ) );
					scope.object.updateProjectionMatrix();
					zoomChanged = true;

				} else {

					console.warn( 'WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.' );
					scope.enableZoom = false;

				}

			} //
			// event callbacks - update the object state
			//


			function handleMouseDownRotate( event ) {

				rotateStart.set( event.clientX, event.clientY );

			}

			function handleMouseDownDolly( event ) {

				dollyStart.set( event.clientX, event.clientY );

			}

			function handleMouseDownPan( event ) {

				panStart.set( event.clientX, event.clientY );

			}

			function handleMouseMoveRotate( event ) {

				rotateEnd.set( event.clientX, event.clientY );
				rotateDelta.subVectors( rotateEnd, rotateStart ).multiplyScalar( scope.rotateSpeed );
				const element = scope.domElement;
				rotateLeft( 2 * Math.PI * rotateDelta.x / element.clientHeight ); // yes, height

				rotateUp( 2 * Math.PI * rotateDelta.y / element.clientHeight );
				rotateStart.copy( rotateEnd );
				scope.update();

			}

			function handleMouseMoveDolly( event ) {

				dollyEnd.set( event.clientX, event.clientY );
				dollyDelta.subVectors( dollyEnd, dollyStart );

				if ( dollyDelta.y > 0 ) {

					dollyOut( getZoomScale() );

				} else if ( dollyDelta.y < 0 ) {

					dollyIn( getZoomScale() );

				}

				dollyStart.copy( dollyEnd );
				scope.update();

			}

			function handleMouseMovePan( event ) {

				panEnd.set( event.clientX, event.clientY );
				panDelta.subVectors( panEnd, panStart ).multiplyScalar( scope.panSpeed );
				pan( panDelta.x, panDelta.y );
				panStart.copy( panEnd );
				scope.update();

			}

			function handleMouseUp( ) { // no-op
			}

			function handleMouseWheel( event ) {

				if ( event.deltaY < 0 ) {

					dollyIn( getZoomScale() );

				} else if ( event.deltaY > 0 ) {

					dollyOut( getZoomScale() );

				}

				scope.update();

			}

			function handleKeyDown( event ) {

				let needsUpdate = false;

				switch ( event.code ) {

					case scope.keys.UP:
						pan( 0, scope.keyPanSpeed );
						needsUpdate = true;
						break;

					case scope.keys.BOTTOM:
						pan( 0, - scope.keyPanSpeed );
						needsUpdate = true;
						break;

					case scope.keys.LEFT:
						pan( scope.keyPanSpeed, 0 );
						needsUpdate = true;
						break;

					case scope.keys.RIGHT:
						pan( - scope.keyPanSpeed, 0 );
						needsUpdate = true;
						break;

				}

				if ( needsUpdate ) {

					// prevent the browser from scrolling on cursor keys
					event.preventDefault();
					scope.update();

				}

			}

			function handleTouchStartRotate( event ) {

				if ( event.touches.length == 1 ) {

					rotateStart.set( event.touches[ 0 ].pageX, event.touches[ 0 ].pageY );

				} else {

					const x = 0.5 * ( event.touches[ 0 ].pageX + event.touches[ 1 ].pageX );
					const y = 0.5 * ( event.touches[ 0 ].pageY + event.touches[ 1 ].pageY );
					rotateStart.set( x, y );

				}

			}

			function handleTouchStartPan( event ) {

				if ( event.touches.length == 1 ) {

					panStart.set( event.touches[ 0 ].pageX, event.touches[ 0 ].pageY );

				} else {

					const x = 0.5 * ( event.touches[ 0 ].pageX + event.touches[ 1 ].pageX );
					const y = 0.5 * ( event.touches[ 0 ].pageY + event.touches[ 1 ].pageY );
					panStart.set( x, y );

				}

			}

			function handleTouchStartDolly( event ) {

				const dx = event.touches[ 0 ].pageX - event.touches[ 1 ].pageX;
				const dy = event.touches[ 0 ].pageY - event.touches[ 1 ].pageY;
				const distance = Math.sqrt( dx * dx + dy * dy );
				dollyStart.set( 0, distance );

			}

			function handleTouchStartDollyPan( event ) {

				if ( scope.enableZoom ) handleTouchStartDolly( event );
				if ( scope.enablePan ) handleTouchStartPan( event );

			}

			function handleTouchStartDollyRotate( event ) {

				if ( scope.enableZoom ) handleTouchStartDolly( event );
				if ( scope.enableRotate ) handleTouchStartRotate( event );

			}

			function handleTouchMoveRotate( event ) {

				if ( event.touches.length == 1 ) {

					rotateEnd.set( event.touches[ 0 ].pageX, event.touches[ 0 ].pageY );

				} else {

					const x = 0.5 * ( event.touches[ 0 ].pageX + event.touches[ 1 ].pageX );
					const y = 0.5 * ( event.touches[ 0 ].pageY + event.touches[ 1 ].pageY );
					rotateEnd.set( x, y );

				}

				rotateDelta.subVectors( rotateEnd, rotateStart ).multiplyScalar( scope.rotateSpeed );
				const element = scope.domElement;
				rotateLeft( 2 * Math.PI * rotateDelta.x / element.clientHeight ); // yes, height

				rotateUp( 2 * Math.PI * rotateDelta.y / element.clientHeight );
				rotateStart.copy( rotateEnd );

			}

			function handleTouchMovePan( event ) {

				if ( event.touches.length == 1 ) {

					panEnd.set( event.touches[ 0 ].pageX, event.touches[ 0 ].pageY );

				} else {

					const x = 0.5 * ( event.touches[ 0 ].pageX + event.touches[ 1 ].pageX );
					const y = 0.5 * ( event.touches[ 0 ].pageY + event.touches[ 1 ].pageY );
					panEnd.set( x, y );

				}

				panDelta.subVectors( panEnd, panStart ).multiplyScalar( scope.panSpeed );
				pan( panDelta.x, panDelta.y );
				panStart.copy( panEnd );

			}

			function handleTouchMoveDolly( event ) {

				const dx = event.touches[ 0 ].pageX - event.touches[ 1 ].pageX;
				const dy = event.touches[ 0 ].pageY - event.touches[ 1 ].pageY;
				const distance = Math.sqrt( dx * dx + dy * dy );
				dollyEnd.set( 0, distance );
				dollyDelta.set( 0, Math.pow( dollyEnd.y / dollyStart.y, scope.zoomSpeed ) );
				dollyOut( dollyDelta.y );
				dollyStart.copy( dollyEnd );

			}

			function handleTouchMoveDollyPan( event ) {

				if ( scope.enableZoom ) handleTouchMoveDolly( event );
				if ( scope.enablePan ) handleTouchMovePan( event );

			}

			function handleTouchMoveDollyRotate( event ) {

				if ( scope.enableZoom ) handleTouchMoveDolly( event );
				if ( scope.enableRotate ) handleTouchMoveRotate( event );

			}

			function handleTouchEnd( ) { // no-op
			} //
			// event handlers - FSM: listen for events and reset state
			//


			function onPointerDown( event ) {

				if ( scope.enabled === false ) return;

				switch ( event.pointerType ) {

					case 'mouse':
					case 'pen':
						onMouseDown( event );
						break;
        // TODO touch

				}

			}

			function onPointerMove( event ) {

				if ( scope.enabled === false ) return;

				switch ( event.pointerType ) {

					case 'mouse':
					case 'pen':
						onMouseMove( event );
						break;
        // TODO touch

				}

			}

			function onPointerUp( event ) {

				switch ( event.pointerType ) {

					case 'mouse':
					case 'pen':
						onMouseUp( event );
						break;
        // TODO touch

				}

			}

			function onMouseDown( event ) {

				// Prevent the browser from scrolling.
				event.preventDefault(); // Manually set the focus since calling preventDefault above
				// prevents the browser from setting it automatically.

				scope.domElement.focus ? scope.domElement.focus() : window.focus();
				let mouseAction;

				switch ( event.button ) {

					case 0:
						mouseAction = scope.mouseButtons.LEFT;
						break;

					case 1:
						mouseAction = scope.mouseButtons.MIDDLE;
						break;

					case 2:
						mouseAction = scope.mouseButtons.RIGHT;
						break;

					default:
						mouseAction = - 1;

				}

				switch ( mouseAction ) {

					case THREE.MOUSE.DOLLY:
						if ( scope.enableZoom === false ) return;
						handleMouseDownDolly( event );
						state = STATE.DOLLY;
						break;

					case THREE.MOUSE.ROTATE:
						if ( event.ctrlKey || event.metaKey || event.shiftKey ) {

							if ( scope.enablePan === false ) return;
							handleMouseDownPan( event );
							state = STATE.PAN;

						} else {

							if ( scope.enableRotate === false ) return;
							handleMouseDownRotate( event );
							state = STATE.ROTATE;

						}

						break;

					case THREE.MOUSE.PAN:
						if ( event.ctrlKey || event.metaKey || event.shiftKey ) {

							if ( scope.enableRotate === false ) return;
							handleMouseDownRotate( event );
							state = STATE.ROTATE;

						} else {

							if ( scope.enablePan === false ) return;
							handleMouseDownPan( event );
							state = STATE.PAN;

						}

						break;

					default:
						state = STATE.NONE;

				}

				if ( state !== STATE.NONE ) {

					scope.domElement.ownerDocument.addEventListener( 'pointermove', onPointerMove );
					scope.domElement.ownerDocument.addEventListener( 'pointerup', onPointerUp );
					scope.dispatchEvent( _startEvent );

				}

			}

			function onMouseMove( event ) {

				if ( scope.enabled === false ) return;
				event.preventDefault();

				switch ( state ) {

					case STATE.ROTATE:
						if ( scope.enableRotate === false ) return;
						handleMouseMoveRotate( event );
						break;

					case STATE.DOLLY:
						if ( scope.enableZoom === false ) return;
						handleMouseMoveDolly( event );
						break;

					case STATE.PAN:
						if ( scope.enablePan === false ) return;
						handleMouseMovePan( event );
						break;

				}

			}

			function onMouseUp( event ) {

				scope.domElement.ownerDocument.removeEventListener( 'pointermove', onPointerMove );
				scope.domElement.ownerDocument.removeEventListener( 'pointerup', onPointerUp );
				if ( scope.enabled === false ) return;
				handleMouseUp( event );
				scope.dispatchEvent( _endEvent );
				state = STATE.NONE;

			}

			function onMouseWheel( event ) {

				if ( scope.enabled === false || scope.enableZoom === false || state !== STATE.NONE && state !== STATE.ROTATE ) return;
				event.preventDefault();
				scope.dispatchEvent( _startEvent );
				handleMouseWheel( event );
				scope.dispatchEvent( _endEvent );

			}

			function onKeyDown( event ) {

				if ( scope.enabled === false || scope.enablePan === false ) return;
				handleKeyDown( event );

			}

			function onTouchStart( event ) {

				if ( scope.enabled === false ) return;
				event.preventDefault(); // prevent scrolling

				switch ( event.touches.length ) {

					case 1:
						switch ( scope.touches.ONE ) {

							case THREE.TOUCH.ROTATE:
								if ( scope.enableRotate === false ) return;
								handleTouchStartRotate( event );
								state = STATE.TOUCH_ROTATE;
								break;

							case THREE.TOUCH.PAN:
								if ( scope.enablePan === false ) return;
								handleTouchStartPan( event );
								state = STATE.TOUCH_PAN;
								break;

							default:
								state = STATE.NONE;

						}

						break;

					case 2:
						switch ( scope.touches.TWO ) {

							case THREE.TOUCH.DOLLY_PAN:
								if ( scope.enableZoom === false && scope.enablePan === false ) return;
								handleTouchStartDollyPan( event );
								state = STATE.TOUCH_DOLLY_PAN;
								break;

							case THREE.TOUCH.DOLLY_ROTATE:
								if ( scope.enableZoom === false && scope.enableRotate === false ) return;
								handleTouchStartDollyRotate( event );
								state = STATE.TOUCH_DOLLY_ROTATE;
								break;

							default:
								state = STATE.NONE;

						}

						break;

					default:
						state = STATE.NONE;

				}

				if ( state !== STATE.NONE ) {

					scope.dispatchEvent( _startEvent );

				}

			}

			function onTouchMove( event ) {

				if ( scope.enabled === false ) return;
				event.preventDefault(); // prevent scrolling

				switch ( state ) {

					case STATE.TOUCH_ROTATE:
						if ( scope.enableRotate === false ) return;
						handleTouchMoveRotate( event );
						scope.update();
						break;

					case STATE.TOUCH_PAN:
						if ( scope.enablePan === false ) return;
						handleTouchMovePan( event );
						scope.update();
						break;

					case STATE.TOUCH_DOLLY_PAN:
						if ( scope.enableZoom === false && scope.enablePan === false ) return;
						handleTouchMoveDollyPan( event );
						scope.update();
						break;

					case STATE.TOUCH_DOLLY_ROTATE:
						if ( scope.enableZoom === false && scope.enableRotate === false ) return;
						handleTouchMoveDollyRotate( event );
						scope.update();
						break;

					default:
						state = STATE.NONE;

				}

			}

			function onTouchEnd( event ) {

				if ( scope.enabled === false ) return;
				handleTouchEnd( event );
				scope.dispatchEvent( _endEvent );
				state = STATE.NONE;

			}

			function onContextMenu( event ) {

				if ( scope.enabled === false ) return;
				event.preventDefault();

			} //


			scope.domElement.addEventListener( 'contextmenu', onContextMenu );
			scope.domElement.addEventListener( 'pointerdown', onPointerDown );
			scope.domElement.addEventListener( 'wheel', onMouseWheel, {
				passive: false
			} );
			scope.domElement.addEventListener( 'touchstart', onTouchStart, {
				passive: false
			} );
			scope.domElement.addEventListener( 'touchend', onTouchEnd );
			scope.domElement.addEventListener( 'touchmove', onTouchMove, {
				passive: false
			} ); // force an update at start

			this.update();

		}

	} // This set of controls performs orbiting, dollying (zooming), and panning.
	// Unlike TrackballControls, it maintains the "up" direction object.up (+Y by default).
	// This is very similar to OrbitControls, another set of touch behavior
	//
	//    Orbit - right mouse, or left mouse + ctrl/meta/shiftKey / touch: two-finger rotate
	//    Zoom - middle mouse, or mousewheel / touch: two-finger spread or squish
	//    Pan - left mouse, or arrow keys / touch: one-finger move


	class MapControls extends OrbitControls {

		constructor( object, domElement ) {

			super( object, domElement );
			this.screenSpacePanning = false; // pan orthogonal to world-space direction camera.up

			this.mouseButtons.LEFT = THREE.MOUSE.PAN;
			this.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
			this.touches.ONE = THREE.TOUCH.PAN;
			this.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;

		}

	}

	THREE.MapControls = MapControls;
	THREE.OrbitControls = OrbitControls;

} )();

/* ===== core/kit ===== */
/* Numbers, screens, materials and the reader for the modelled parts in /assets. */
(function () {
  const LAB = window.LAB = window.LAB || {}, T = THREE, K = LAB.kit = {}, AS = window.LAB_ASSETS, { PI } = Math;
  LAB.tabs = [];
  const rawHex = T.Color.prototype.setHex; T.Color.prototype.setHex = function (h) { return rawHex.call(this, h).convertSRGBToLinear(); }; // colours are given in sRGB, light is computed in linear
  const clamp = K.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  K.lerp = (a, b, t) => a + (b - a) * t; K.smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  K.rng = (a = 7) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const memo = {}; K.once = (key, make) => memo[key] || (memo[key] = make());
  LAB.fmt = (v, d = 1) => { const s = v.toFixed(d); return (+s === 0 ? s.replace('-', '') : s).replace('-', '−'); };
  K.mesh = (g, m, pos, shadow = true) => { const o = new T.Mesh(g, m); if (pos) o.position.set(...pos); o.castShadow = shadow; o.receiveShadow = true; return o; };

  /* ---------- modelled parts ---------- */
  const bytes = s => { const b = atob(s), n = b.length, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  const geoOf = d => {
    if (d._g) return d._g; const p = new Uint16Array(bytes(d.p)), n = p.length / 3, P = new Float32Array(n * 3), nr = new Int8Array(bytes(d.n)), N = new Int8Array(n * 4), ao = new Uint8Array(bytes(d.a)), O = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[3 * i + k] = d.lo[k] + p[3 * i + k] / 65535 * d.sp[k]; N[4 * i + k] = nr[3 * i + k]; } O[4 * i] = ao[i]; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(N, 4), 3, 0, true)); g.setAttribute('ao', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(O, 4), 1, 0, true));
    g.setIndex(new T.BufferAttribute(d.b ? new Uint32Array(bytes(d.i)) : new Uint16Array(bytes(d.i)), 1)); g.computeBoundingSphere(); g.userData.shared = true; d.p = d.n = d.a = d.i = null; return d._g = g;
  };

  /* ---------- materials ----------
     patch(material, id, {u: uniforms, vh/v: vertex code, fh/f: colour code, end: final code}) can be used several times on one material. */
  const patch = K.patch = (m, id, o) => {
    const L = m.userData.px = (m.userData.px || []).concat([[id, o]]);
    m.onBeforeCompile = sh => { for (const [, q] of L) { Object.assign(sh.uniforms, q.u || {}); const V = (a, b) => { sh.vertexShader = sh.vertexShader.replace(a, b); }, F = (a, b) => { sh.fragmentShader = sh.fragmentShader.replace(a, b); };
      if (q.vh) V('#include <common>', '#include <common>\n' + q.vh); if (q.vn) V('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + q.vn); if (q.v) V('#include <begin_vertex>', '#include <begin_vertex>\n' + q.v); if (q.fh) F('#include <common>', '#include <common>\n' + q.fh); if (q.f) F('#include <color_fragment>', '#include <color_fragment>\n' + q.f); if (q.r) F('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + q.r); if (q.pre) F('#include <tonemapping_fragment>', q.pre + '\n#include <tonemapping_fragment>'); if (q.end) F('#include <dithering_fragment>', '#include <dithering_fragment>\n' + q.end); } };
    m.customProgramCacheKey = () => L.map(q => q[0]).join('|'); return m;
  };
  /* soft shading that was calculated in Blender for each corner of the model */
  const shade = m => patch(m, 'ao', { vh: 'attribute float ao;varying float vAo;', v: 'vAo=ao;', fh: 'varying float vAo;', pre: 'gl_FragColor.rgb*=mix(vec3(.10,.115,.14),vec3(1.),pow(vAo,.85));' });
  /* wood: growth rings and fibres drawn from the position inside the block, so the pattern fits on all sides */
  const NOISE = 'float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}';
  const wood = (m, a, b, ring, amt, streak) => { const A = new T.Color(a), B = new T.Color(b), v = c => `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; return patch(m, 'wood' + a + ring, { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: `{vec3 q=vPw*vec3(1.3,1.,1.);float w=n3(q*vec3(1.6,5.,5.))*${streak.toFixed(2)};float x=(q.y+q.z*.35)*${ring.toFixed(1)}+w*6.;float k=.5+.5*sin(x*6.2832);float fw=fwidth(x);k=mix(k,.5,smoothstep(.35,.9,fw));float fi=n3(vPw*vec3(9.,240.,240.));fi=mix(fi,.5,smoothstep(.3,1.,fwidth(vPw.y*240.)+fwidth(vPw.z*240.)));float s=n3(q*vec3(1.1,16.,16.)+7.);diffuseColor.rgb=mix(${v(A)},${v(B)},clamp(pow(k,2.)*${amt.toFixed(2)}+(fi-.5)*.35+(s-.4)*.55,0.,1.));}` }); };
  /* clear glass on white: nearly invisible face-on, darker towards its edges, bright where it reflects a lamp */
  const glass = K.glass = (m, base, edge, pw = 2.2) => patch(m, 'glass' + base + edge + pw, { pre: `{float fr=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),${pw.toFixed(2)});float sp=dot(reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(.333));vec3 tint=mix(diffuse,diffuse*.30,fr);float a=mix(${base.toFixed(3)},${edge.toFixed(3)},fr);float w=clamp(sp*.42,0.,.75);gl_FragColor=vec4(mix(tint,vec3(1.25),w/(w+a+1e-4)),clamp(a+w*(1.-a),0.,1.));}` });
  const P = o => new T.MeshPhysicalMaterial(o), S = o => new T.MeshStandardMaterial(o), D2 = T.DoubleSide;
  const MAT = {
    satin: () => S({ color: 0xf4f6f8, roughness: .34 }), white: () => P({ color: 0xeef1f3, roughness: .33, clearcoat: .6, clearcoatRoughness: .10 }), dark: () => S({ color: 0x20262d, roughness: .42, metalness: .35 }), black: () => S({ color: 0x121417, roughness: .62 }),
    steel: () => S({ color: 0xb9c1c8, roughness: .24, metalness: 1 }), chrome: () => S({ color: 0xdfe4e8, roughness: .075, metalness: 1 }), brass: () => S({ color: 0xd9ae55, roughness: .22, metalness: 1 }), bronze: () => S({ color: 0xc98d4e, roughness: .28, metalness: 1 }), copper: () => S({ color: 0xd9793f, roughness: .25, metalness: 1 }),
    red: () => P({ color: 0xdc143c, roughness: .42, clearcoat: .4, clearcoatRoughness: .2 }), felt: () => S({ color: 0xc9304a, roughness: .95 }), rubber: () => S({ color: 0x24272b, roughness: .72 }), glow: () => new T.MeshBasicMaterial({ color: 0x12b5d6, toneMapped: false }),
    spruce: () => wood(P({ roughness: .36, clearcoat: .55, clearcoatRoughness: .12 }), 0xecc88c, 0xc08a4a, 62, .40, .25), rosewood: () => wood(P({ roughness: .34, clearcoat: .7, clearcoatRoughness: .08 }), 0x6b3420, 0x2f150d, 30, .42, .45), mahogany: () => wood(P({ roughness: .4, clearcoat: .4, clearcoatRoughness: .15 }), 0x9b5630, 0x5b2a17, 24, .5, .6), walnut: () => wood(P({ roughness: .42, clearcoat: .35, clearcoatRoughness: .2 }), 0x8a5a36, 0x54321d, 52, .55, .5), maple: () => wood(S({ roughness: .5 }), 0xe6c79a, 0xc79a62, 22, .4, .6), ebony: () => wood(S({ roughness: .38 }), 0x2a211e, 0x120e0d, 40, .5, .5),
    ivory: () => P({ color: 0xf3ead6, roughness: .35, clearcoat: .4 }), pearl: () => P({ color: 0xf4f7f5, roughness: .12, clearcoat: 1 }), tortoise: () => patch(P({ color: 0x3a1a10, roughness: .15, clearcoat: 1, clearcoatRoughness: .04 }), 'tort', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb=mix(vec3(.035,.010,.006),vec3(.42,.12,.03),smoothstep(.45,.75,n3(vPw*34.)*.7+n3(vPw*90.)*.3));' }),
    lacquer: () => patch(P({ color: 0x1660d8, roughness: .34, metalness: .35, clearcoat: 1, clearcoatRoughness: .04 }), 'flake', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb*=.75+.9*step(.86,h3(floor(vPw*420.)))*(1.-smoothstep(.4,1.4,fwidth(vPw.y*420.)));' }),
    paper: () => S({ color: 0x2b3036, roughness: .82 }), ferrite: () => S({ color: 0x33373c, roughness: .7, metalness: .2 }), spider: () => S({ color: 0xd8a23a, roughness: .85 }),
    cartilage: () => P({ color: 0xdfe6e6, roughness: .38, clearcoat: .5, clearcoatRoughness: .25 }), mucosa: () => P({ color: 0xd4837c, roughness: .42, clearcoat: .5, clearcoatRoughness: .25 }), lung: () => P({ color: 0xe0a19b, roughness: .5, transparent: true, opacity: .8 }), voicebox: () => S({ color: 0xdc143c, emissive: 0xdc143c, emissiveIntensity: .35, roughness: .4 }),
    blue: () => P({ color: 0x1f74d6, roughness: .4, clearcoat: .4 }), yellow: () => S({ color: 0xffc20e, roughness: .5 }), paperc: () => S({ color: 0xf1e9d8, roughness: .8 }), gravel: () => patch(S({ color: 0xb7aa98, roughness: .8 }), 'grav', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb*=.45+.95*n3(vPw*26.);' }),
    suit: () => patch(S({ color: 0xe9ebec, roughness: .86 }), 'cloth', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb*=.90+.12*n3(vPw*60.)-.22*smoothstep(.34,.03,vPw.y)*n3(vPw*22.);' }), suitw: () => P({ color: 0xf2f4f5, roughness: .4, clearcoat: .4, clearcoatRoughness: .2 }), boot: () => S({ color: 0x8d949b, roughness: .8 }), visor: () => P({ color: 0xf0a92e, roughness: .06, metalness: 1, clearcoat: 1, clearcoatRoughness: .02 }),
    regolith: () => patch(S({ color: 0x6f6e6d, roughness: .97 }), 'rego', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb*=.52+.42*n3(vPw*14.)+.34*n3(vPw*75.)+.22*n3(vPw*260.);' }), bulb: () => S({ color: 0xdfe5e8, roughness: .3 }),
    rock: () => patch(S({ color: 0x9a8b7a, roughness: .95 }), 'rock', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: '{float y=vPw.y+.03*n3(vPw*5.);float b=n3(vec3(y*46.,2.,vPw.z*1.5));vec3 q=mix(vec3(.20,.125,.075),vec3(.40,.30,.20),b);q=mix(q,vec3(.34,.20,.11),smoothstep(.55,.8,n3(vec3(y*21.,7.,1.))));q=mix(q,vec3(.13,.12,.10),.55*smoothstep(.5,.85,n3(vec3(vPw.x*30.,vPw.y*4.,vPw.z*30.))));diffuseColor.rgb=q*(.45+.45*n3(vPw*40.)+.35*n3(vPw*190.));}' }), bush: () => patch(S({ color: 0x3c5a26, roughness: 1 }), 'bush', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb=mix(vec3(.018,.045,.010),vec3(.10,.17,.035),n3(vPw*260.));' }), meadow: () => patch(S({ color: 0x7fa05a, roughness: 1 }), 'mead', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb=mix(vec3(.060,.125,.022),vec3(.20,.21,.065),n3(vPw*9.))*(.40+.60*n3(vPw*60.)+.55*n3(vPw*340.));' }), sand: () => patch(S({ color: 0xcdb48a, roughness: .95 }), 'sand', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb=mix(vec3(.30,.21,.12),vec3(.66,.52,.33),clamp(.5+.5*sin(vPw.y*95.+4.*n3(vPw*6.)),0.,1.)*.45+.4*n3(vPw*16.))*(.70+.45*n3(vPw*150.));' }), sea: () => glass(S({ color: 0x2c8fc4, roughness: .05, transparent: true, depthWrite: false }), .26, .62, 1.6),
    oak: () => wood(P({ roughness: .45, clearcoat: .3, clearcoatRoughness: .2 }), 0xd9ad74, 0xb98148, 34, .35, .5), oak2: () => wood(P({ roughness: .5 }), 0xb98452, 0x8a5a30, 40, .4, .5), plaster: () => S({ color: 0xf3f0ea, roughness: .85 }), brassl: () => S({ color: 0xd9ae55, roughness: .3, metalness: .9 }), velvet: () => { const m = S({ color: 0x9c1230, roughness: .9 }); m.side = D2; return m; }, c1: () => S({ color: 0x2f5d8c, roughness: .85 }), c2: () => S({ color: 0x3e6b56, roughness: .85 }), c3: () => S({ color: 0xc9c3b6, roughness: .85 }), c4: () => S({ color: 0x5a5367, roughness: .85 }), skin1: () => S({ color: 0xb98060, roughness: .6 }), skin2: () => S({ color: 0x8a5a3e, roughness: .6 }), hair: () => S({ color: 0x1d1714, roughness: .7 }),
    redhull: () => P({ color: 0xa62b22, roughness: .5, clearcoat: .3 }), navy: () => P({ color: 0x15355e, roughness: .35, clearcoat: .6, clearcoatRoughness: .15 }), deck: () => { const m = S({ color: 0x4f8a6b, roughness: .8 }); m.side = D2; return m; }, orange: () => P({ color: 0xf06a14, roughness: .4, clearcoat: .4 }),
    fur: () => patch(S({ color: 0x5a3c28, roughness: .95 }), 'fur', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb*=.55+.6*n3(vPw*vec3(120.,420.,420.))+.45*n3(vPw*26.);' }), wing: () => patch(S({ color: 0x4a2f25, roughness: .62 }), 'wing', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb*=.75+.35*n3(vPw*30.)+.25*n3(vPw*vec3(260.,20.,90.));' }), bone: () => S({ color: 0x5d3a2a, roughness: .6 }), mouth: () => S({ color: 0x7a2a30, roughness: .5 }), mothfur: () => patch(S({ color: 0x94713f, roughness: .95 }), 'mfur', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb*=.6+.7*n3(vPw*420.);' }), mothwing: () => patch(S({ color: 0xa9835a, roughness: .85 }), 'mwing', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: '{float r=length(vPw.xz-vec2(.0,.004));float b=smoothstep(.35,.65,.5+.5*sin(r*290.+3.*n3(vPw*90.)));diffuseColor.rgb*=mix(.42,1.05,b)*(.8+.4*n3(vPw*500.));}' }), steelb: () => patch(S({ color: 0xa9b2ba, roughness: .34, metalness: .85 }), 'brush', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb*=.86+.22*n3(vPw*vec3(5.,300.,300.));' }),
    glass: () => glass(S({ color: 0xa9cdd3, roughness: .03, transparent: true, depthWrite: false, side: D2 }), .035, .62), clear: () => glass(S({ color: 0x8fb9d6, roughness: .06, transparent: true, depthWrite: false }), .07, .72, 1.7), water: () => glass(S({ color: 0x58b4dc, roughness: .03, transparent: true, depthWrite: false }), .34, .72, 1.6)
  }, SHADED = n => !['glass', 'clear', 'glow', 'water', 'sea'].includes(n), MC = {};
  K.material = n => MC[n] || (MC[n] = (() => { const m = MAT[n](); m.name = n; return SHADED(n) ? shade(m) : m; })());
  K.fresh = n => { const m = MAT[n](); return SHADED(n) ? shade(m) : m; }; // own copy, for parts that bend
  K.shade = shade;
  /* One movable part as a group of meshes, one per material. swap = { material name: replacement } */
  K.part = (set, part, swap = {}) => { const g = new T.Group(); for (const [n, d] of Object.entries(AS[set].geo[part])) { const m = swap[n] || K.material(n), x = K.mesh(geoOf(d), m, null, !m.transparent && n !== 'glow'); x.name = n; if (n === 'screen' && !x.geometry.attributes.uv) { const p = x.geometry.attributes.position, B = LAB_ASSETS[set].geo[part][n], q = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { q[2 * i] = (p.getX(i) - B.lo[0]) / B.sp[0]; q[2 * i + 1] = (p.getY(i) - B.lo[1]) / B.sp[1]; } x.geometry.setAttribute('uv', new T.BufferAttribute(q, 2)); } if (m.transparent) { x.renderOrder = 4; x.receiveShadow = false; if (m.side === T.DoubleSide && !swap[n]) { /* far side first, near side after it */ x.material = K.once('b' + n, () => { const q = MAT[n](); q.side = T.BackSide; return q; }); const y = x.clone(); y.material = K.once('f' + n, () => { const q = MAT[n](); q.side = T.FrontSide; return q; }); x.renderOrder = 2; y.renderOrder = 6; g.add(y); } } g.add(x); } return g; };
  /* Soft contact shadow, calculated in Blender */
  K.contact = set => K.once('ct' + set, () => { const c = AS[set].ct, d = new Uint8Array(bytes(c.d)), n = c.n, t = new T.DataTexture(d, n, n, T.LuminanceFormat); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; const [a, b, e, f] = c.r, m = new T.Mesh(new T.PlaneGeometry(b - a, f - e).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { t: { value: t } }, vertexShader: 'varying vec2 u;void main(){u=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;void main(){vec2 e=smoothstep(vec2(0.),vec2(.22),u)*smoothstep(vec2(0.),vec2(.22),1.-u);gl_FragColor=vec4(.05,.08,.12,(1.-texture2D(t,u).r)*e.x*e.y*.8);}' })); m.position.set((a + b) / 2, .0008, (e + f) / 2); m.renderOrder = 1; return m; }).clone();

  /* ---------- screens ---------- */
  const txt = LAB.txt = (g, s, x, y, px, c = '#e6f1f6', wt = 600, al = 'center') => { g.font = `${wt} ${px}px system-ui,"Segoe UI",sans-serif`; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  K.screen = (px, py) => { const c = document.createElement('canvas'); c.width = px; c.height = py; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; const m = new T.MeshBasicMaterial({ map: t, toneMapped: false }); let key = null; m.set = (k, draw) => { if (k === key) return; key = k; g.fillStyle = '#071521'; g.fillRect(0, 0, px, py); draw(g, px, py); t.needsUpdate = true; }; return m; };
  LAB.C = { K: '#5aa9ff', P: '#5fe3cb', H: '#ff6a76', E: '#ffc24a', T: '#e6f1f6', M: '#93adba' };
})();
/* ===== core/engine ===== */
/* One renderer for all tabs: plain white space, studio lighting, soft shadows, a faint reflection in the plinth, full 360 degree orbit. */
(function () {
  const T = THREE, K = LAB.kit, E = LAB.engine = { dirty: true, adaptive: true, stats: {} };
  let R, cam, ctl, canvas, box, overlay, sim = null, W = 1, H = 1, pr = 1, lvl = 0, zoomTo = null, flying = null, moved = false, env, mirCam, mirRT;
  const v = new T.Vector3(), reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches; E.mirror = { tex: { value: null }, mat: { value: new T.Matrix4() }, on: { value: 0 } };
  /* Photo studio: bright walls with large lamps, and dark panels that give metal and glass their contrast. */
  function studio() {
    const s = new T.Scene(), b = (c, i, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide, toneMapped: false })); m.position.set(x, y, z); s.add(m); };
    b(0xe9eef4, .62, 20, 12, 20, 0, 4, 0); b(0xf2f4f6, .80, 19.8, .1, 19.8, 0, -1.9, 0); b(0xffffff, 7, 6, .1, 5, -1, 9.6, 2); b(0xfff4e6, 8, .1, 5, 3.2, -9.6, 4.5, 3); b(0xeaf4ff, 5, .1, 6, 2.2, 9.6, 4, -2); b(0xffffff, 5, 3.4, 5, .1, 3.5, 4.5, 9.6); b(0xffffff, 4, 3, 5, .1, -4, 4, -9.6);
    for (const [x, z, w, d] of [[-9.4, -2.6, .1, 3.4], [9.4, 3.4, .1, 3.6], [-3.4, 9.4, 3.6, .1], [2.4, -9.4, 4.2, .1]]) b(0x1b2530, .8, w, 9, d, x, 3, z);
    const pm = new T.PMREMGenerator(R), t = pm.fromScene(s, .012).texture; pm.dispose(); s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); return t;
  }
  E.init = (cv, stage, ov) => {
    canvas = cv; box = stage; overlay = ov; R = E.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }); R.setClearColor(0xffffff, 1); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.outputEncoding = T.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.info.autoReset = false;
    pr = Math.min(1.5, Math.max(1, window.devicePixelRatio || 1)); if (pr < 1.5) pr = 1.5; /* also on ordinary screens, so that thin edges stay smooth; E.tune lowers it on slow devices */
    cam = E.camera = new T.PerspectiveCamera(28, 1, .1, 100); ctl = E.controls = new T.OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.dampingFactor = .09; ctl.rotateSpeed = .6; ctl.panSpeed = .7; ctl.zoomSpeed = .8; ctl.addEventListener('start', () => { moved = true; zoomTo = null; flying = null; }); ctl.addEventListener('change', () => { E.dirty = true; });
    mirCam = new T.PerspectiveCamera(); mirRT = new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat }); mirRT.texture.encoding = T.sRGBEncoding; E.mirror.tex.value = mirRT.texture; env = studio();
    new ResizeObserver(() => E.resize()).observe(box); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); E.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { E.lost = false; env = studio(); E.scenes.forEach(s => { s.environment = env; }); E.dirty = true; });
    let dn = null; canvas.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY, performance.now()]; }); window.addEventListener('pointerup', e => { if (!dn) return; const q = dn; dn = null; if (Math.hypot(e.clientX - q[0], e.clientY - q[1]) < 6 && performance.now() - q[2] < 500 && e.target === canvas) tap(e); }); E.resize();
  };
  /* A tap on a model: the open tab decides what happens. */
  const ray = new T.Raycaster(); ray.params.Line.threshold = .02;
  function tap(e) { if (!sim || !sim.tap) return; const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; cam.updateMatrixWorld(); ray.setFromCamera({ x: x / r.width * 2 - 1, y: 1 - y / r.height * 2 }, cam); const L = sim.targets ? sim.targets() : [], hit = L.length && ray.intersectObjects(L, true).find(h => { for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; }); sim.tap(!!hit, p => { v.set(...p).project(cam); return Math.hypot((v.x * .5 + .5) * W - x, (-v.y * .5 + .5) * H - y); }); }
  E.scenes = new Set();
  E.stage = () => {
    const s = new T.Scene(), root = new T.Group(); s.environment = env; E.scenes.add(s); s.add(root); const k = new T.DirectionalLight(0xfff6ea, 1.9); k.position.set(-1.7, 4.4, 2.6); k.target.position.set(0, .4, 0); s.add(k.target, k); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); const c = k.shadow.camera; c.left = -2.1; c.right = 2.1; c.top = 2.0; c.bottom = -2.0; c.near = 1.5; c.far = 9; k.shadow.bias = -.0005; k.shadow.normalBias = .006; k.shadow.radius = 4;
    const f = new T.DirectionalLight(0xe6f0ff, .5); f.position.set(3, 2.2, -3.2); s.add(f);
    /* floor: the page white, darker only where the plinth keeps light away */
    const fl = new T.Mesh(new T.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;void main(){vec2 q=p-vec2(.10,-.12);float d=length(q)-1.72;float a=.30*exp(-max(d,0.)*14.)+.055*exp(-max(d,0.)*3.2);a*=smoothstep(4.4,3.,length(p));gl_FragColor=vec4(.16,.22,.30,a);}' })); fl.position.y = -.1; fl.renderOrder = -2; s.add(fl);
    return { scene: s, root };
  };
  /* The polished plinth shows a faint, soft reflection of what stands on it. */
  E.polish = m => K.patch(m, 'mir', { u: { mTex: E.mirror.tex, mMat: E.mirror.mat, mOn: E.mirror.on }, vh: 'uniform mat4 mMat;varying vec4 vMir;varying vec3 vWp;', v: 'vWp=(modelMatrix*vec4(position,1.)).xyz;vMir=mMat*vec4(vWp,1.);', fh: 'uniform sampler2D mTex;uniform float mOn;varying vec4 vMir;varying vec3 vWp;', end: 'if(mOn>.5&&vWp.y>-.0025){vec2 q=vMir.xy/vMir.w;vec4 r=vec4(0.);float w=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){float g=exp(-float(i*i+j*j)*.3);r+=texture2D(mTex,q+vec2(float(i),float(j)*1.4)*.0016)*g;w+=g;}r/=w;float f=1.-abs(normalize(vViewPosition).y);gl_FragColor.rgb=mix(gl_FragColor.rgb,r.rgb/max(r.a,.001),r.a*.17);}' });
  function drawMirror() {
    const t = ctl.target, c = cam.position; mirCam.fov = cam.fov * 1.1; mirCam.aspect = cam.aspect; mirCam.near = cam.near; mirCam.far = cam.far; mirCam.updateProjectionMatrix(); mirCam.position.set(c.x, -c.y, c.z); mirCam.up.set(0, 1, 0).applyQuaternion(cam.quaternion); mirCam.up.y *= -1; mirCam.lookAt(t.x, -t.y, t.z); mirCam.updateMatrixWorld();
    E.mirror.mat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mirCam.projectionMatrix).multiply(mirCam.matrixWorldInverse); const h = sim.hide.filter(o => o.visible); h.forEach(o => { o.visible = false; }); const fl = sim.scene.children.filter(o => o.renderOrder === -2); fl.forEach(o => { o.visible = false; }); R.setClearColor(0xffffff, 0); R.setRenderTarget(mirRT); R.clear(); R.render(sim.scene, mirCam); R.setRenderTarget(null); R.setClearColor(0xffffff, 1); h.concat(fl).forEach(o => { o.visible = true; });
  }
  E.setSim = s => { sim = s; overlay.textContent = ''; moved = false; if (s) { s.labels.forEach(l => { l.el = null; }); E.home(true); } E.dirty = true; };
  const insets = () => H < 420 ? [42, 44] : [40, 48];
  function homePose() { const c = sim.cam, [a, b] = insets(), asp = W / H, n = K.clamp((1.25 - asp) / .6, 0, 1); cam.fov = K.lerp(28, 40, n); const tv = Math.tan(cam.fov * Math.PI / 360), w = K.lerp(c.w, c.wNarrow || c.w, n), d = Math.max(w / 2 / (tv * asp), c.h / 2 / (tv * (H - a - b) / H)), t = new T.Vector3(...c.target); if (n > .5 && c.tNarrow) t.set(...c.tNarrow); return { t, p: new T.Vector3(...c.dir).normalize().multiplyScalar(d).add(t), d }; }
  E.home = now => { if (!sim) return; const q = homePose(); moved = false; zoomTo = null; ctl.minDistance = q.d * .22; ctl.maxDistance = q.d * 1.9; ctl.minPolarAngle = .03; ctl.maxPolarAngle = 1.55; if (now || reduced()) { ctl.target.copy(q.t); cam.position.copy(q.p); ctl.update(); flying = null; } else flying = { u: 0, p0: cam.position.clone(), t0: ctl.target.clone(), ...q }; E.dirty = true; };
  E.zoom = k => { moved = true; flying = null; const d = cam.position.distanceTo(ctl.target); zoomTo = K.clamp((zoomTo || d) * k, ctl.minDistance, ctl.maxDistance); E.dirty = true; };
  E.orbit = (da, dp) => { moved = true; flying = null; const o = cam.position.clone().sub(ctl.target), s = new T.Spherical().setFromVector3(o); s.theta += da; s.phi = K.clamp(s.phi + dp, ctl.minPolarAngle, ctl.maxPolarAngle); cam.position.copy(ctl.target).add(o.setFromSpherical(s)); E.dirty = true; };
  E.resize = () => { if (!R) return; const r = box.getBoundingClientRect(); W = Math.max(2, Math.round(r.width)); H = Math.max(2, Math.round(r.height)); R.setPixelRatio(pr); R.setSize(W, H, false); mirRT.setSize(Math.round(W * pr) >> 1, Math.round(H * pr) >> 1); if (sim && !moved) E.home(true); E.dirty = true; if (sim) E.render(); };
  E.cameraTick = dt => {
    if (flying) { flying.u = Math.min(1, flying.u + dt / .6); const k = K.smooth(flying.u); /* swing round the model instead of flying through it */ const a = new T.Spherical().setFromVector3(flying.p0.clone().sub(flying.t0)), b = new T.Spherical().setFromVector3(flying.p.clone().sub(flying.t)); let d = b.theta - a.theta; d -= Math.round(d / 6.28318531) * 6.28318531; ctl.target.lerpVectors(flying.t0, flying.t, k); cam.position.setFromSpherical(new T.Spherical(K.lerp(a.radius, b.radius, k), K.lerp(a.phi, b.phi, k), a.theta + d * k)).add(ctl.target); if (flying.u >= 1) flying = null; E.dirty = true; }
    if (zoomTo) { const o = cam.position.clone().sub(ctl.target), d = o.length(), n = reduced() ? zoomTo : d + (zoomTo - d) * Math.min(1, dt * 9); cam.position.copy(ctl.target).add(o.setLength(n)); if (Math.abs(n - zoomTo) < zoomTo * .002) zoomTo = null; E.dirty = true; }
    if (sim) { const p = .9, c = sim.cam.target, t = ctl.target, ox = t.x, oy = t.y, oz = t.z; t.set(K.clamp(ox, c[0] - p, c[0] + p), K.clamp(oy, .1, 1.5), K.clamp(oz, c[2] - p, c[2] + p)); cam.position.x += t.x - ox; cam.position.y += t.y - oy; cam.position.z += t.z - oz; }
    ctl.enableDamping = !flying; ctl.update(); if (cam.position.y < .03) { cam.position.y = .03; cam.lookAt(ctl.target); }
  };
  E.render = () => {
    if (!sim || E.lost) return; R.info.reset(); cam.aspect = W / H; const [a, b] = insets(), d = cam.position.distanceTo(ctl.target); cam.setViewOffset(W, H, 0, (b - a) / 2, W, H); cam.near = Math.max(.03, d * .06); cam.far = d + 9; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const mir = lvl < 1; E.mirror.on.value = mir ? 1 : 0; R.shadowMap.autoUpdate = true; if (mir) { drawMirror(); R.shadowMap.autoUpdate = false; }
    R.render(sim.scene, cam); layoutLabels(); E.stats.calls = R.info.render.calls; E.stats.tris = R.info.render.triangles; E.dirty = false;
  };
  /* Labels are page text so they stay sharp; they are pushed apart when they would overlap. */
  function layoutLabels() {
    const act = [];
    for (const l of sim.labels) {
      let e = l.el; if (!e) { e = l.el = document.createElement('div'); e.className = 'lb ' + (l.cls || ''); e.innerHTML = '<b></b><i></i>'; overlay.appendChild(e); e._t = null; }
      const s = typeof l.text === 'function' ? l.text() : l.text; let show = !!s; if (show) { v.set(0, 0, 0); l.at(v); v.project(cam); show = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1; } if (e._s !== show) { e.style.display = show ? '' : 'none'; e._s = show; } if (!show) continue;
      if (e._t !== s) { e.firstChild.textContent = s; e._t = s; e._w = e.offsetWidth; e._h = e.firstChild.offsetHeight; } act.push({ e, x: (v.x * .5 + .5) * W, y: (-v.y * .5 + .5) * H, w: e._w, h: e._h, pr: l.pr || 0, lift: l.lift === undefined ? 12 : l.lift });
    }
    act.sort((a, b) => b.pr - a.pr || b.y - a.y); const put = [], cap = document.querySelector('.caption'), min = Math.max(44, cap ? cap.offsetTop + cap.offsetHeight + 4 : 0), max = H - 56;
    for (const a of act) {
      const cx = K.clamp(a.x, a.w / 2 + 6, W - a.w / 2 - 6), clash = ty => put.find(p => Math.abs(p.cx - cx) < (p.w + a.w) / 2 + 4 && ty < p.ty + p.h + 3 && ty + a.h + 3 > p.ty); let ty = Math.min(a.y - a.lift - a.h, max - a.h), n = 0, hit;
      do { hit = clash(ty); if (hit) ty = a.lift < 0 ? hit.ty + hit.h + 4 : hit.ty - a.h - 4; } while (hit && ++n < 12);
      if (ty < min || ty > max - a.h) { ty = K.clamp(ty, min, max - a.h); if (clash(ty)) { a.e.style.display = 'none'; a.e._s = false; continue; } }
      put.push({ cx, w: a.w, h: a.h, ty }); a.e.style.transform = `translate(${(cx - a.w / 2).toFixed(1)}px,${ty.toFixed(1)}px)`; const L = a.y - ty - a.h, i = a.e.lastChild; i.style.height = Math.max(0, L).toFixed(0) + 'px'; i.style.left = K.clamp(a.x - cx + a.w / 2, 4, a.w - 4).toFixed(0) + 'px';
    }
  }
  let acc = 0, cnt = 0; // step quality down on slow devices instead of dropping frames
  E.tune = ms => { if (!E.adaptive) return; acc += ms; if (++cnt < 45) return; const a = acc / cnt; acc = cnt = 0; if (a > 34 && lvl < 3) { lvl++; if (lvl === 2) { pr = 1; E.resize(); } if (lvl === 3) { pr = .75; E.scenes.forEach(s => s.traverse(o => { if (o.isDirectionalLight) o.castShadow = false; })); E.resize(); } E.dirty = true; } E.stats.level = lvl; };
  E.disposeSim = s => { E.scenes.delete(s.scene); s.scene.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } }); (s.own || []).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); };
})();
/* ===== core/sound ===== */
/* Real tones made in the browser. Their loudness follows the same vibration that moves the picture, at real speed. */
(function () {
  const Q = LAB.sound = { on: true, ready: false }; let C, out, voices = {}, cur = null;
  const osc = (type, f, to) => { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.value = f; g.gain.value = 0; o.connect(g); g.connect(to); o.start(); return { o, g }; }, set = (p, v, k = .012) => p.setTargetAtTime(v, C.currentTime, k);
  const noise = () => { const b = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = C.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; }, filt = (t, f, q, to) => { const b = C.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  /* each voice: play(level 0..1, frequency, extra) is called on every frame */
  const make = {
    bell: () => { const m = [[1, .5], [1.98, .32], [2.94, .22], [4.1, .12]].map(([k, a]) => ({ k, a, v: osc('sine', 1180 * k, out) })); return { play(e, f, x = 1) { m.forEach((q, i) => set(q.v.g.gain, e * q.a * (.35 + .65 * x), .004)); }, off() { m.forEach(q => set(q.v.g.gain, 0)); } }; },
    knock: () => { const m = [[1, .7], [2.7, .3]].map(([k, a]) => ({ k, a, v: osc('sine', 600 * k, out) })); return { play(e, f) { m.forEach(q => { set(q.v.o.frequency, f * q.k, .002); set(q.v.g.gain, e * q.a, .003); }); }, off() { m.forEach(q => set(q.v.g.gain, 0)); } }; },
    voice: () => { const g = C.createGain(); g.gain.value = 0; const s = C.createOscillator(); s.type = 'sawtooth'; s.frequency.value = 120; s.connect(g); s.start(); [[730, 8, 1], [1090, 10, .55], [2440, 12, .25]].forEach(([f, q, a]) => { const k = C.createGain(); k.gain.value = a * 1.5; k.connect(out); g.connect(filt('bandpass', f, q, k)); }); const l = filt('lowpass', 260, .7, out); g.connect(l); return { play(e, f) { set(s.frequency, f * (1 + .006 * Math.sin(C.currentTime * 32)), .02); set(g.gain, e * .5); }, off() { set(g.gain, 0); } }; },
    breath: () => { const n = C.createGain(); n.gain.value = 0; noise().connect(n); n.connect(filt('lowpass', 700, .5, out)); return { play(e) { set(n.gain, e * .05, .05); }, off() { set(n.gain, 0); } }; },
    clap: () => { const n = C.createGain(); n.gain.value = 0; const f = filt('bandpass', 1400, .7, out); noise().connect(n); n.connect(f); return { play(e, q) { set(f.frequency, q, .004); set(n.gain, e * 1.5, .002); }, off() { set(n.gain, 0); } }; },
    ping: () => { const a = osc('sine', 1200, out), b = osc('sine', 2400, out); return { play(e, f) { a.o.frequency.value = f; b.o.frequency.value = f * 2; set(a.g.gain, e * .6, .004); set(b.g.gain, e * .12, .004); }, off() { set(a.g.gain, 0); set(b.g.gain, 0); } }; },
    /* dry sound plus the reverberation of the hall: noise that fades by 60 dB in the reverberation time */
    hall: () => { const bus = C.createGain(), wet = C.createGain(), n = C.createGain(), v = C.createGain(); wet.gain.value = n.gain.value = v.gain.value = 0; bus.connect(out); let cv = null, key = 0; const nf = filt('bandpass', 1400, .7, bus); noise().connect(n); n.connect(nf); const s = C.createOscillator(); s.type = 'sawtooth'; s.frequency.value = 150; s.connect(v); s.start(); [[600, 7, 1.4], [1100, 9, .8], [2500, 11, .35]].forEach(([f, q, a]) => { const k = C.createGain(); k.gain.value = a; k.connect(bus); v.connect(filt('bandpass', f, q, k)); }); wet.connect(out);
      return { play(e, f, x) { const k = x.rt.toFixed(2); if (k !== key) { key = k; if (cv) { bus.disconnect(cv); cv.disconnect(); } const N = Math.ceil(C.sampleRate * x.rt), b = C.createBuffer(1, N, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < N; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-6.91 * i / N); cv = C.createConvolver(); cv.buffer = b; bus.connect(cv); cv.connect(wet); } set(wet.gain, 1.1, .01); set(n.gain, x.words ? 0 : e * 1.5, .002); set(v.gain, x.words ? e * .7 : 0, .008); if (x.words) set(s.frequency, f * (1 + .05 * Math.sin(C.currentTime * 7)), .02); }, off() { set(n.gain, 0); set(v.gain, 0); set(wet.gain, 0, .03); } }; },
    reed: () => { const g = C.createGain(); g.gain.value = 0; const s = C.createOscillator(); s.type = 'sawtooth'; s.connect(g); s.start(); const l = filt('lowpass', 2600, .5, out); g.connect(l); return { play(e, f) { s.frequency.value = f; set(g.gain, e * .45); }, off() { set(g.gain, 0); } }; },
    speaker: () => { const m = [1, 2, 3, 4].map(k => osc('sine', 110 * k, out)); return { play(e, f) { m.forEach((q, i) => { q.o.frequency.value = f * (i + 1); set(q.g.gain, e * [.6, .3, .16, .08][i]); }); }, off() { m.forEach(q => set(q.g.gain, 0)); } }; }
  };
  /* Browsers allow sound only after the first click or key press. */
  const wake = () => { if (Q.ready) { if (C.state === 'suspended') C.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; C = Q.ctx = new AC(); const k = C.createDynamicsCompressor(); out = C.createGain(); out.gain.value = Q.on ? .32 : 0; out.connect(k); k.connect(C.destination); Q.an = C.createAnalyser(); out.connect(Q.an); Q.ready = true; if (C.state === 'suspended') C.resume(); };
  ['pointerdown', 'keydown', 'touchend'].forEach(e => window.addEventListener(e, wake, { capture: true, passive: true }));
  Q.toggle = () => { Q.on = !Q.on; if (Q.ready) set(out.gain, Q.on ? .32 : 0, .02); };
  Q.play = (name, e, f, x) => { if (!Q.ready || C.state !== 'running') return; if (cur && cur !== name) voices[cur].off(); cur = name; if (!name) return; (voices[name] || (voices[name] = make[name]())).play(Math.max(0, e), f, x); };
  Q.hush = () => { if (cur && voices[cur]) voices[cur].off(); cur = null; };
})();
/* ===== models/rigs ===== */
/* Stage, instruments and shared behaviour. Scene lengths are free units; the plinth top is y = 0. Every rig has
   start(P) back to rest, env(t) size of the vibration 0..1, wave(t) position of the vibrating part -1..1,
   step(dt, t) things that fly or fall, draw(t) pose, tone(e) what is heard. */
(function () {
  const LAB = window.LAB, K = LAB.kit, E = LAB.engine, T = THREE, F = LAB.fmt, { sin, cos, exp, sqrt, abs, PI, min, max, pow } = Math, TAU = 2 * PI, clamp = K.clamp;
  LAB.T0 = .55; const T0 = LAB.T0;
  LAB.stage = () => {
    const { scene, root } = E.stage(), s = { scene, root, hide: [], labels: [], own: [], t: 0, done: false }, d = K.part('dais', 'dais', { satin: K.once('top', () => E.polish(K.fresh('satin'))) }); d.children.forEach(m => { m.castShadow = false; }); scene.add(d); s.hide.push(d);
    s.contact = (set, x, z, ry = 0, par = root) => { const g = new T.Group(); g.add(K.contact(set)); g.position.set(x, 0, z); g.rotation.y = ry; par.add(g); s.hide.push(g); return g; };
    s.display = (x, z, ry) => { const m = K.screen(944, 556), g = new T.Group(); s.own.push(m); g.add(K.part('kit', 'display'), K.part('kit', 'screen', { screen: m })); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g); s.contact('kit', x, z, ry); return m; };
    /* Round level columns, 24 light rings each */
    s.columns = (list, dx = .27) => {
      const n = 24, st = .0232, y0 = .044, M = new T.Matrix4(), c = new T.Color(), geo = new T.CylinderGeometry(.027, .027, .0165, 28); const cs = list.map(([, hex, , x, z]) => { const g = K.part('kit', 'column'); g.add(K.part('kit', 'tube')); g.position.set(x, 0, z); root.add(g); const b = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ toneMapped: false }), n); for (let k = 0; k < n; k++) { M.setPosition(x, y0 + (k + .5) * st, z); b.setMatrixAt(k, M); b.setColorAt(k, c.set(0)); } b.frustumCulled = false; b.renderOrder = 3; root.add(b); return { b, x, z, col: new T.Color(hex) }; });
      return { set(v) { cs.forEach((o, i) => { for (let k = 0; k < n; k++) { const u = clamp(v[i] * n - k, 0, 1); o.b.setColorAt(k, c.setRGB(.62, .67, .71).lerp(o.col, u)); } o.b.instanceColor.needsUpdate = true; }); }, labels: list.map((l, i) => ({ cls: l[2], pr: 1, text: l[0], at: v => v.set(cs[i].x, .63, cs[i].z), lift: 6 })) };
    };
    /* Microphone at p, looking at q */
    s.mic = (p, q) => { const g = new T.Group(), h = K.part('kit', 'mic'), x = q[0] - p[0], z = q[2] - p[2], a = Math.atan2(z, -x); h.position.y = p[1]; const post = K.part('kit', 'micpost'), y = p[1] - .05; post.scale.y = y; post.position.set(.105, 0, 0); const f = K.part('kit', 'micfoot'); f.position.x = .105; g.add(h, post, f); g.position.set(p[0], 0, p[2]); g.rotation.y = a; root.add(g); return g; };
    return s;
  };
  const at = (o, p, r = [0, 0, 0]) => { o.position.set(...p); o.rotation.set(...r); return o; };
  /* Electric striker. `down`: which way the arm hangs. swing(a) turns the arm; a = 0 is contact. */
  const striker = (g, x, y, part = 'arm', post = true) => { const m = new T.Group(), a = K.part('tools', part); m.add(K.part('tools', 'motor'), a); m.position.set(x, y, 0); g.add(m); if (post) { const p = K.part('tools', 'post'), f = K.part('tools', 'foot'); p.position.set(0, -y, -.17); p.scale.y = y - .03; f.position.set(0, -y, -.17); m.add(p, f); } m.arm = a; return m; };
  /* Swing: wait, draw back, hit at t = T0, bounce away and stay clear. 1 = far away, 0 = contact */
  const hit = t => t < T0 - .30 ? 1 : t < T0 - .14 ? 1 + .25 * K.smooth((t - T0 + .30) / .16) : t < T0 ? 1.25 * (1 - pow((t - T0 + .14) / .14, 2)) : K.smooth(min(1, (t - T0) / .28));
  /* Envelopes. Struck: fades with tau. Driven: grows to full size, then stops soon after the drive ends. The touch (from tc on) absorbs the vibration quickly. */
  const base = r => Object.assign(r, { tc: Infinity, tp: Infinity, start(P) { r.P = P; r.tc = r.tp = Infinity; if (r.init) r.init(P); }, touch(t) { if (r.tp === Infinity) { r.tp = t; r.tc = t + .28; } },
    env(t) { if (t < T0 || r.mute && r.mute()) return 0; const cut = t > r.tc ? exp(-(t - r.tc) / .05) : 1; if (r.drive) { const e = 1 - exp(-(min(t, r.t1()) - T0) / .22); return e * (t > r.t1() ? exp(-(t - r.t1()) / .10) : 1) * cut; } return max(0, (exp(-(t - T0) / r.tau) - .012) / .988) * cut; },
    amp(t) { return r.env(t) * r.force(); }, force: () => [0, .45, .72, 1][r.P.q || 2], phase: t => TAU * r.f() / r.slow * (t - T0), wave: t => r.amp(t) * sin(r.phase(t)), end: () => { const e = r.drive ? r.t1() + .9 : T0 + r.tau * 4.4; return min(e, r.tc + 1.5); }, pad: t => r.tp === Infinity ? 1 : 1 - K.smooth((t - r.tp) / .28), step() {}, targets: () => [r.g] }, r.own || {});
  const R = LAB.rigs = {}, group = (s, x, z = 0, ry = 0) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; s.root.add(g); return g; };
  const phiF = u => { u = clamp(u, 0, 1); return u * u * (6 - 4 * u + u * u) / 3; }; // shape of a bending prong, fixed at its foot

  LAB.tool = { at, striker, hit, base, group }; // building blocks for the sound sources

  /* ---------- shared behaviour of the tabs ---------- */
  /* get() gives the rig that is in use. The clock runs in real time; only the picture of the fast vibration is slowed. */
  LAB.source = (s, get) => {
    s.reset = () => { s.t = 0; s.done = false; s.used = false; const r = get(); r.start(s.P); }; s.restart = s.reset;
    s.step = dt => { const r = get(); s.t += dt; if (s.auto && s.auto.touch && s.t >= T0 + s.auto.touch) r.touch(s.t); r.step(dt, s.t); if (s.t >= r.end()) { s.done = true; if (s.after) s.after(); } }; s.level = () => get().amp(s.t); s.rec = () => s.done || !get().recv ? 0 : get().recv(s.t); s.hear = () => get().tone(s.done ? 0 : get().amp(s.t), s.t); s.vib = () => get().amp(s.t) > .02; s.touchNow = () => { const r = get(); if (s.t > T0 && !s.done && s.vib()) { r.touch(s.t); s.used = true; return true; } return false; };
    s.clock = () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.t - T0) + ' s'; return s;
  };
  /* Trace on the display: position of the vibrating part against time */
  LAB.trace = (mon, s, r, o) => {
    const k = Math.floor(s.t * 14) + '|' + s.done + JSON.stringify(s.P) + (o.key || ''); mon.set(k, (g, W, H) => {
      const C = LAB.C, x = 56, y = 86, w = W - 112, h = 262, m = y + h / 2, span = o.span || 6, X = t => x + (t / span) * w; LAB.txt(g, o.title, x, 44, 34, C.T, 720, 'left'); g.fillStyle = '#0d2434'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(147,173,186,.75)'; for (let q = x + 6; q < x + w - 6; q += 22) g.fillRect(q, m - 1.5, 12, 3); LAB.txt(g, o.rest || 'rest position', x + w - 12, m + 22, 24, C.M, 600, 'right');
      g.strokeStyle = C.P; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); const te = min(s.t, span), n = 620; for (let i = 0; i <= n; i++) { const t = te * i / n, q = m - clamp(t < T0 && !o.pre ? 0 : r.wave(t), -1.15, 1.15) * h * .43; i ? g.lineTo(X(t), q) : g.moveTo(X(t), q); } g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(te), m - clamp(s.t < T0 && !o.pre ? 0 : r.wave(te), -1.15, 1.15) * h * .43, 8, 0, 7); g.fill();
      const v = s.vib(), c = (q, a, b, col) => { LAB.txt(g, a, q, 398, 27, C.M, 650); LAB.txt(g, b, q, 462, 52, col, 800); }; c(W * .27, o.what, v ? 'VIBRATING' : 'STILL', v ? C.H : C.M); c(W * .74, 'SOUND', v ? 'YES' : 'NO', v ? C.K : C.M); if (o.foot) LAB.txt(g, o.foot, W / 2, 522, 25, C.E, 650); });
  };
  /* Two traces: the source above, the listener below */
  LAB.heard = v => v > .3 ? 'Yes' : v > .045 ? 'Faint' : 'No';
  LAB.duo = (mon, s, r, o) => {
    const k = Math.floor(s.t * 14) + '|' + s.done + JSON.stringify(s.P) + (o.key || ''); mon.set(k, (g, W, H) => {
      const C = LAB.C, x = 56, w = W - 112, h = 140, span = o.span || 6, te = min(s.t, span), strip = (y, name, f, c) => { LAB.txt(g, name, x, y - 24, 30, C.T, 720, 'left'); g.fillStyle = '#0d2434'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(147,173,186,.6)'; for (let q = x + 6; q < x + w - 6; q += 22) g.fillRect(q, y + h / 2 - 1.5, 12, 3); g.strokeStyle = c; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); let px = 0, py = 0; for (let i = 0; i <= 560; i++) { const t = te * i / 560; px = x + t / span * w; py = y + h / 2 - clamp(t < T0 ? 0 : f(t), -1.1, 1.1) * h * .42; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 7, 0, 7); g.fill(); };
      strip(54, o.a, r.wave, C.H); strip(250, o.b, r.wave2, C.K); const v = s.vib(), q = LAB.heard(s.rec()), c = (X, a, b, col) => { LAB.txt(g, a, X, 428, 26, C.M, 650); LAB.txt(g, b, X, 484, 48, col, 800); }; c(W * .27, 'SOURCE', v ? 'VIBRATING' : 'STILL', v ? C.H : C.M); c(W * .74, 'SOUND ARRIVES', q.toUpperCase(), q === 'No' ? C.M : C.K); if (o.foot) LAB.txt(g, o.foot, W / 2, 532, 25, C.E, 650); });
  };
})();
/* ===== models/rigs ===== */
/* Places where sound comes back: cliff, hall, sea, night flight, steel block. Every rig has at{}, the places of its labels. */
(function () {
  const LAB = window.LAB, K = LAB.kit, T = THREE, F = LAB.fmt, { at, base, group } = LAB.tool, T0 = LAB.T0, { sin, cos, exp, sqrt, abs, PI, min, max, floor, round } = Math, TAU = 2 * PI, clamp = K.clamp, R = LAB.rigs = {};
  const BLUE = new T.Color(0x2f86e0), DEEP = new T.Color(0x0a2f7a), PALE = new T.Color(0x9ccdf5), RED = new T.Color(0xdc143c);
  /* Many small balls that stand for the particles of a medium */
  const dots = (par, n, r, seg = 8) => { const m = new T.InstancedMesh(new T.SphereGeometry(r, seg, max(5, seg - 2)), new T.MeshStandardMaterial({ roughness: .4 }), n), M = new T.Matrix4(), c = new T.Color(); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, BLUE); par.add(m); return { m, put(i, x, y, z, k = 1) { M.makeScale(k, k, k); M.setPosition(x, y, z); m.setMatrixAt(i, M); }, tint(i, q) { m.setColorAt(i, q < 0 ? c.copy(BLUE).lerp(PALE, min(1, -q)) : c.copy(BLUE).lerp(DEEP, min(1, q))); }, done() { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }; };
  /* Loudspeaker of any size; it looks towards +x and its cone moves by u (in its own size) */
  const speaker = (s, par, x, y, k, stand = true) => { const g = new T.Group(), b = new T.Group(); b.rotation.z = -PI / 2; b.scale.setScalar(k); g.position.set(x, 0, 0); b.position.y = y; g.add(b); par.add(g); b.add(K.part('speakerfull', 'frame'), K.part('speakerfull', 'magnet')); const cone = K.part('speakerfull', 'cone'), uS = { value: 0 }; b.add(cone); const flex = n => { const m = K.patch(K.fresh(n), 'flex', { u: { uS }, vh: 'uniform float uS;', v: '{float r=length(position.xz);float w=r>.3?clamp((.428-r)/.056,0.,1.):clamp((.232-r)/.125,0.,1.);transformed.y+=uS*w*w*(3.-2.*w);}' }); m.side = T.DoubleSide; s.own.push(m); return m; }; b.add(K.part('speakerfull', 'surround', { rubber: flex('rubber'), spider: flex('spider') })); if (stand) { const p = K.part('tools', 'post'), f = K.part('tools', 'foot'), dx = -.32 * k; p.position.set(dx, 0, 0); p.scale.y = y - .255 * k + .01; f.position.set(dx, 0, 0); g.add(p, f); } g.move = u => { uS.value = cone.position.y = u; }; return g; };

  const GOLD = 0xc77700;
  /* Double arrow between two moving points; it marks one wavelength */
  const bracket = (s, par, z) => { const m = new T.MeshBasicMaterial({ color: GOLD, toneMapped: false }), g = new T.Group(); s.own.push(m); const bar = K.mesh(new T.CylinderGeometry(.0042, .0042, 1, 10).rotateZ(PI / 2), m, null, false), a = K.mesh(new T.ConeGeometry(.013, .036, 20).rotateZ(PI / 2), m, null, false), b = K.mesh(new T.ConeGeometry(.013, .036, 20).rotateZ(-PI / 2), m, null, false), p = [0, 1].map(() => K.mesh(new T.CylinderGeometry(.0026, .0026, 1, 8), m, null, false)); g.add(bar, a, b, ...p); g.position.z = z; par.add(g); return { g, set(x0, x1, y, y0, y1 = y + .02) { g.visible = x1 > x0 + .08; bar.position.set((x0 + x1) / 2, y, 0); bar.scale.x = max(.01, x1 - x0 - .06); a.position.set(x0 + .018, y, 0); b.position.set(x1 - .018, y, 0); p.forEach((o, i) => { o.position.set(i ? x1 : x0, (y0 + y1) / 2, 0); o.scale.y = y1 - y0; }); } }; };
  /* Printed plate */
  const plate = (s, par, w, h, px, pos, draw, two) => { const m = K.screen(px, round(px * h / w)); s.own.push(m); if (two) m.side = T.DoubleSide; const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(...pos); par.add(o); o.set = (k, f = draw) => m.set(k, (g, W, H) => { g.fillStyle = '#fbfcfd'; g.fillRect(0, 0, W, H); f(g, W, H); }); o.set(0); return o; };
  LAB.board = (mon, key, o) => mon.set(key, (g, W) => { const C = LAB.C; LAB.txt(g, o.title, 56, 52, 36, C.T, 720, 'left'); o.rows.forEach(([a, b, c], i) => { const y = 142 + i * 92; g.fillStyle = '#0d2434'; g.fillRect(48, y - 38, W - 96, 76); LAB.txt(g, a, 72, y, 32, C.M, 650, 'left'); LAB.txt(g, b, W - 72, y, 50, c, 800, 'right'); }); LAB.txt(g, o.foot, W / 2, 142 + o.rows.length * 92 + (4 - o.rows.length) * 40, o.px || 46, C.E, 800); });
  LAB.graph = (mon, key, o) => mon.set(key, (g, W, H) => { const C = LAB.C, x = 130, y = 84, w = W - 190, h = 350, X = v => x + (v - o.x[0]) / (o.x[1] - o.x[0]) * w, Y = v => y + h - (v - o.y[0]) / (o.y[1] - o.y[0]) * h; LAB.txt(g, o.title, 56, 42, 34, C.T, 720, 'left'); g.fillStyle = '#0d2434'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(147,173,186,.22)'; g.lineWidth = 2; for (const v of o.xt) { g.beginPath(); g.moveTo(X(v), y); g.lineTo(X(v), y + h); g.stroke(); LAB.txt(g, String(v), X(v), y + h + 24, 26, C.M, 650); } for (const v of o.yt) { g.beginPath(); g.moveTo(x, Y(v)); g.lineTo(x + w, Y(v)); g.stroke(); LAB.txt(g, o.fy(v), x - 14, Y(v), 26, C.M, 650, 'right'); } g.strokeStyle = o.c; g.lineWidth = 6; g.beginPath(); for (let i = 0, on = 0; i <= 200; i++) { const v = o.x[0] + (o.x[1] - o.x[0]) * i / 200, q = Y(o.f(v)); if (q < y || q > y + h) continue; on++ ? g.lineTo(X(v), q) : g.moveTo(X(v), q); } g.stroke(); for (const [a, b, c, t, side] of o.pts) { g.fillStyle = c; g.beginPath(); g.arc(X(a), Y(b), 13, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); if (t) LAB.txt(g, t, X(a) + (side || 24), Y(b) - 26, 32, C.T, 750, side < 0 ? 'right' : 'left'); } LAB.txt(g, o.foot, W / 2, H - 38, 32, C.E, 750); });
  const ORANGE = 0xff8a00, BACK = 0x1f7ae6;
  /* Travelling pulse: a few rings and a pale disc. set(position on its axis, radius, opacity) */
  const pulse = (s, par, axis, n = 3, gap = .02) => { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: ORANGE, transparent: true, depthWrite: false, toneMapped: false }), md = new T.MeshBasicMaterial({ color: ORANGE, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }), rg = Array.from({ length: n }, () => K.mesh(new T.TorusGeometry(1, .022, 12, 72), m, null, false)), d = K.mesh(new T.CircleGeometry(1, 56), md, null, false); s.own.push(m, md); g.add(d, ...rg); g.renderOrder = 8; rg.forEach(o => { o.renderOrder = 8; }); d.renderOrder = 7; if (axis === 'x') g.rotation.y = PI / 2; else g.rotation.x = PI / 2; par.add(g); g.set = (x, y, z, R, op, back) => { g.visible = op > .01; g.position.set(x, y, z); m.color.setHex(back ? BACK : ORANGE); md.color.copy(m.color); m.opacity = op; md.opacity = op * .16; d.scale.setScalar(R); rg.forEach((o, i) => { o.scale.set(R * (1 - .10 * i), R * (1 - .10 * i), min(1, .3 / R) * R); o.position.z = (axis === 'x' ? 1 : -1) * gap * i * (back ? 1 : -1); }); }; g.set(0, 0, 0, .1, 0); return g; };
  const contact = (s, g, set, x = 0, z = 0) => { const h = new T.Group(); h.add(K.contact(set)); h.position.set(x, 0, z); g.add(h); s.hide.push(h); };
  const beat = (u, k) => u < 0 ? 0 : exp(-u / k);

  /* ---------- 1 · echo from a cliff: first in real time, then as a slow replay ---------- */
  R.cliff = (s, X) => {
    const g = group(s, X, .04), M = .014, XS = -.86, Y = .40, SL = 8, RP = 1.7; contact(s, g, 'cliff'); g.add(K.part('cliff', 'field')); const ro = new T.Group(); ro.add(K.part('cliff', 'rock'), K.part('cliff', 'turf')); ro.position.y = .050; g.add(ro);
    const hg = new T.Group(), w1 = new T.Group(), w2 = new T.Group(), b2 = K.part('clap', 'board'); b2.rotation.y = PI; w1.add(K.part('clap', 'board')); w2.add(b2); hg.add(K.part('clap', 'hinge'), w1, w2); hg.position.set(XS, .235, -.07); g.add(hg); const po = K.part('tools', 'post'), fo = K.part('tools', 'foot'); po.scale.y = .12; po.position.set(XS, .058, -.07); fo.position.set(XS, .055, -.07); g.add(po, fo);
    const mi = new T.Group(), mh = K.part('kit', 'mic'), mp = K.part('kit', 'micpost'), mf = K.part('kit', 'micfoot'); mh.position.y = .345; mp.scale.y = .295; mp.position.x = mf.position.x = .105; mi.add(mh, mp, mf); mi.rotation.y = PI; mi.position.set(XS + .02, .055, .15); g.add(mi);
    const st = plate(s, g, 1.42, .030, 3072, [XS + .70, .031, .4775], (c, W, H) => { c.fillStyle = '#182c46'; for (let i = 0; i <= 20; i++) c.fillRect((.01 + i * 5 * M) / 1.42 * W - 2, 0, 4, i % 2 ? 14 : 24); for (let i = 0; i <= 10; i++) LAB.txt(c, i * 10 + (i ? '' : ' m'), max(40, (.01 + i * 10 * M) / 1.42 * W), H * .70, 34, '#182c46', 750); }), pu = pulse(s, g, 'x'), br = bracket(s, g, .34); st.position.x = XS - .01 + .71;
    const r = base({ g, slow: 1, f: () => 1, tau: .1, SL, RP, at: { src: [X + XS, .60, -.03], mic: [X + XS + .02, .46, .19], rock: [0, 0, 0], d: [0, 0, 0], pu: [0, 0, 0] }, own: {
      force: () => 1, te: () => 2 * r.P.d / (r.P.V || 343), real: t => t < T0 + RP, u: t => t < T0 + RP ? t - T0 : (t - T0 - RP) / SL, end: () => T0 + RP + r.te() * SL + 1.2, es: () => .85 / (1 + r.P.d / 45),
      amp: t => { const u = r.u(t); return u < 0 ? 0 : beat(u, r.real(t) ? .05 : .03); }, recv: t => { const u = r.u(t) - r.te(); return u < 0 ? 0 : r.es() * beat(u, .05); },
      draw(t) { const u = r.u(t), te = r.te(), xw = r.P.d * M, k = max(0, u / te), out = k < .5, o1 = q => q < 0 ? .52 * (1 - K.smooth((q + .16) / .16)) : .10 * K.smooth(q / .5), o = t < T0 + .9 ? o1(t - T0) : t < T0 + RP - .16 ? K.lerp(.10, .52, K.smooth((t - T0 - .9) / .5)) : o1(t - T0 - RP); w1.rotation.z = -o; w2.rotation.z = o; ro.position.x = XS + xw + .012; const s0 = out ? k * 2 : 2 - k * 2, on = u > 0 && k < 1; pu.set(XS + (xw - .010) * s0, Y, .02, .07 + .15 * min(1, k) * min(1, r.P.d / 60), on ? out ? .95 : .85 * (.45 + .55 * r.es()) : 0, !out); br.set(XS, XS + xw, .125, .07, .14); r.k = k; r.out = out; r.at.rock = [X + XS + xw + .20, .86, .1]; r.at.d = [X + XS + xw / 2, .125, .40]; r.at.pu = [X + XS + (xw - .010) * s0, Y + .13, .05]; },
      tone: (e, t) => { if (!r.real(t) || t < T0) return ['clap', 0, 1400]; const u = t - T0; return ['clap', max(beat(u, .035), u > r.te() ? r.es() * beat(u - r.te(), .045) : 0), u > r.te() ? 1250 : 1400]; } } }); return r;
  };

  /* ---------- 2 · reverberation in a hall of 20 m x 14 m x 8 m ---------- */
  R.hall = (s, X) => {
    const g = group(s, X, 0), L = 1.60, D = 1.12, H = .64, B = new T.Group(); B.position.y = .22; g.add(B); const pl = K.mesh(new T.BoxGeometry(1.5, .18, 1.0), K.material('white'), [0, .09, 0]); g.add(pl); contact(s, g, 'hall'); const wl = K.part('hall', 'walls'), pe = K.part('hall', 'people'), cu = K.part('hall', 'curtain'); wl.children.forEach(m => { m.castShadow = false; }); B.add(K.part('hall', 'shell'), wl, K.part('hall', 'panels'), K.part('hall', 'seats'), pe, cu); const lamps = []; B.traverse(o => { if (o.isMesh && !cu.children.includes(o) && o.material === K.material('brassl')) lamps.push(o); }); const sp = speaker(s, B, -.60, .235, .20, false), pp = K.mesh(new T.CylinderGeometry(.008, .008, .16, 16), K.material('steel'), [-.66, .12, 0]); B.add(pp); const S0 = [-.55, .235, 0], NG = 170, N = NG * 3, d = dots(B, N, .0082), rnd = K.rng(14), Q = Array.from({ length: N }, () => { const u = rnd() * 2 - 1, a = rnd() * TAU, q = sqrt(1 - u * u); return [q * cos(a), u, q * sin(a), rnd()]; }), hot = new T.Color(ORANGE); for (let i = 0; i < N; i++) d.m.setColorAt(i, hot); const fold = (p, a, b) => { const w = b - a; let q = ((p - a) % (2 * w) + 2 * w) % (2 * w); return a + (q > w ? 2 * w - q : q); };
    const VOL = 2240, SP = 343 * .08 / 20, r = base({ g, slow: 20, f: () => 150, tau: 1, at: { spk: [X - .60, .60, .02], cur: [X + .30, .83, -.52], aud: [X + .20, .36, .40], wall: [X - .30, .72, -.55] }, own: {
      force: () => 1, A: () => 110 + (r.P.c ? 120 : 0) + (r.P.p ? 90 : 0), rt: () => .161 * VOL / r.A(), times: () => r.P.s === 'words' ? [0, .38, .76] : [0], last: () => r.P.s === 'words' ? .92 : .03, end: () => T0 + r.last() + max(1.6, r.rt() + .5), amp: t => { const u = t - T0; if (r.P.s === 'clap') return u < 0 ? 0 : beat(u, .035); for (const a of r.times()) if (u >= a && u < a + .16) return sin(PI * (u - a) / .16) ** .5; return 0; },
      lev: t => { const u = t - T0, k = 6.91 / r.rt(); let e = 0; for (const a of r.times()) if (u > a) { const w = r.P.s === 'words' ? .16 : .02, q = min(1, (u - a) / w); e += q * (u - a > w ? exp(-2 * k * (u - a - w)) : 1); } return e; }, db: t => { const e = r.lev(t); return e > 1e-9 ? 10 * Math.log10(e) : -90; },
      draw(t) { pe.visible = !!r.P.p; cu.visible = !!r.P.c; lamps.forEach(o => { o.visible = !r.P.c; }); sp.move(.06 * r.amp(t) * sin(t * 60)); const u = t - T0, k = 6.91 / r.rt(), ts = r.times(); let n = 0; for (let i = 0; i < N; i++) { const q = Q[i], j = floor(i / NG), a = ts[j], v = u - a; if (a === undefined || v <= 0 || exp(-2 * k * v) < q[3] ** 2.6) { d.put(i, 0, 0, 0, 0); continue; } n++; const l = v * SP + .03; d.put(i, fold(S0[0] + q[0] * l, -L / 2 + .012, L / 2 - .012), fold(S0[1] + q[1] * l, .012, H - .012), fold(S0[2] + q[2] * l, -D / 2 + .012, D / 2 - .012), min(1, v / .1)); } d.m.instanceMatrix.needsUpdate = true; r.n = n; },
      tone: (e, t) => ['hall', r.P.s === 'clap' ? beat(t - T0, .02) : e, 150, { rt: r.rt(), words: r.P.s === 'words' }] } }); return r;
  };

  /* ---------- 3 · sonar (1000 m wide, depth 1 m = .00115) ---------- */
  const DEP = [120, 140, 190, 300, 420, 450, 360, 180, 90, 150, 230]; LAB.depth = x => { x = clamp(x, 0, 10); const i = min(9, floor(x)), t = x - i, p = k => DEP[clamp(i + k, 0, 10)], [a, b, c, d] = [p(-1), p(0), p(1), p(2)]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); };
  R.sonar = (s, X) => {
    const g = group(s, X, 0), W = 1.50, DZ = .66, ZR = .20, YW = .74, KD = .00115, CX = v => (v - 5) * .115, C = 1500 * KD / 5, hx = (x, z) => { const v = x / .115 + 5, w = K.smooth(clamp((ZR - .09 - z) / .42, 0, 1)); return YW - KD * K.lerp(LAB.depth(v), LAB.depth(v - 1.4 * (ZR - z)) * .88 + 22 * sin(z * 17 + v * 1.7), w); }; { const c = K.contact('hall'), h = new T.Group(); h.add(c); h.scale.set(.92, 1, .66); g.add(h); s.hide.push(h); }
    g.add(K.mesh(new T.BoxGeometry(W + .10, .055, DZ + .10), K.material('white'), [0, .0275, 0]), K.mesh(new T.BoxGeometry(1.2, .004, .003), K.material('glow'), [0, .028, DZ / 2 + .051], false)); const NX = 220, NZ = 60, P = [], I = [], sm = K.fresh('sand'), base0 = .056; sm.side = T.DoubleSide; s.own.push(sm); for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = -W / 2 + W * i / NX, z = -DZ / 2 + DZ * j / NZ; P.push(x, hx(x, z), z); } for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const wall = (n, f) => { const o = P.length / 3; for (let i = 0; i <= n; i++) { const [x, z] = f(i / n), y = hx(x, z); for (let k = 0; k <= 8; k++) P.push(x, base0 + (y - base0) * k / 8, z); } for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) { const a = o + i * 9 + k; I.push(a, a + 9, a + 1, a + 1, a + 9, a + 10); } }; wall(NX, u => [-W / 2 + W * u, DZ / 2]); wall(NX, u => [W / 2 - W * u, -DZ / 2]); wall(NZ, u => [W / 2, DZ / 2 - DZ * u]); wall(NZ, u => [-W / 2, -DZ / 2 + DZ * u]); const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(P, 3)); ge.setAttribute('ao', new T.Float32BufferAttribute(new Float32Array(P.length / 3).fill(1), 1)); ge.setIndex(I); ge.computeVertexNormals(); g.add(K.mesh(ge, sm));
    const wm = K.fresh('sea'), wb = new T.Mesh(new T.BoxGeometry(W - .002, YW - base0, DZ - .002), wm); wb.position.y = (YW + base0) / 2; wb.renderOrder = 3; g.add(wb); const uT = { value: 0 }, tm = K.patch(new T.MeshPhysicalMaterial({ color: 0x2f9fd0, roughness: .08, clearcoat: 1, transparent: true, opacity: .62, depthWrite: false, side: T.DoubleSide }), 'swell', { u: { uT }, vh: 'uniform float uT;', vn: 'objectNormal=normalize(vec3(-.075*cos(position.x*30.+uT*1.3)-.05*cos(position.x*17.-position.z*23.+uT),1.,.06*cos(position.x*17.-position.z*23.+uT)-.05*cos(position.z*41.+uT*1.7)));', v: 'transformed.y+=.0025*sin(position.x*30.+uT*1.3)+.0025*sin(position.x*17.-position.z*23.+uT)+.0012*sin(position.z*41.+uT*1.7);' }), top = new T.Mesh(new T.PlaneGeometry(W, DZ, 130, 50).rotateX(-PI / 2), tm); top.position.y = YW; top.renderOrder = 5; g.add(top); s.own.push(wm, tm);
    const sh = new T.Group(), ra = K.part('ship', 'radar'); ra.position.set(.075, .222, 0); sh.add(K.part('ship', 'ship'), ra); sh.scale.setScalar(.86); g.add(sh); const pu = pulse(s, g, 'y'), br = new T.Group(), bm = new T.MeshBasicMaterial({ color: GOLD, toneMapped: false }); s.own.push(bm); const ln = K.mesh(new T.CylinderGeometry(.0035, .0035, 1, 8), bm, null, false), ca = K.mesh(new T.ConeGeometry(.011, .030, 18), bm, null, false), cb = K.mesh(new T.ConeGeometry(.011, .030, 18).rotateX(PI), bm, null, false); br.add(ln, ca, cb); br.position.z = DZ / 2 + .012; g.add(br);
    const r = base({ g, slow: 5, f: () => 1200, tau: .1, at: { ship: [0, 0, 0], pu: [0, 0, 0], d: [0, 0, 0], bed: [X + .58, .50, .33] }, own: {
      force: () => 1, D: () => LAB.depth(r.P.x), te: () => 2 * r.D() / 1500, tb: () => T0 + r.te() * 5, end: () => r.tb() + 1.4, amp: t => t < T0 ? 0 : beat(t - T0, .12), recv: t => .6 * beat(t - r.tb(), .16),
      draw(t) { const x = CX(r.P.x), k = max(0, (t - T0) / (r.te() * 5)), out = k < .5, s0 = out ? 2 * k : 2 - 2 * k, y0 = YW - .010, y1 = YW - r.D() * KD, y = K.lerp(y0, y1 + .002, s0); uT.value = t; ra.rotation.y = t * 2.4; sh.position.set(x - .017, YW + .0025 * sin(t * 1.4) - .002, ZR); sh.rotation.z = .010 * sin(t * 1.1); sh.rotation.x = .014 * sin(t * .8 + 1); pu.set(x, y, ZR, .018 + .10 * min(1, k) * (y0 - y1) / .5 + .02 * min(1, k), k > 0 && k < 1 ? .95 : 0, !out); br.visible = k >= 1; br.position.x = x; ln.position.y = (YW + y1) / 2; ln.scale.y = YW - y1 - .03; ca.position.y = YW - .015; cb.position.y = y1 + .015; r.k = k; r.out = out; r.at.ship = [X + x + .06, YW + .20, ZR]; r.at.pu = [X + x + .12, y, .1]; r.at.d = [X + x, (YW + y1) / 2, DZ / 2 + .02]; },
      tone: (e, t) => ['ping', max(r.amp(t), r.recv(t)), 1200] } }); return r;
  };

  /* ---------- 4 · bat and moth (1 m = .28) ---------- */
  R.bat = (s, X) => {
    const g = group(s, X, 0), M = .28, Y = .66, XB = -.74, HX = .150 * 1.5, SL = 100; const ba = new T.Group(), wr = new T.Group(), wl = new T.Group(); ba.scale.setScalar(1.5); ba.add(K.part('bat', 'body'), K.part('bat', 'tail'), wr, wl); const rw = K.part('bat', 'wing'); wr.add(rw); const lw = K.part('bat', 'wing'); lw.scale.z = -1; wl.add(lw); wr.position.set(.004, .010, .024); wl.position.set(.004, .010, -.024); g.add(ba); const mo = new T.Group(), m1 = K.part('bat', 'mwing'), m2 = K.part('bat', 'mwing'), a1 = new T.Group(), a2 = new T.Group(); m2.scale.z = -1; a1.add(m1); a2.add(m2); a1.position.y = a2.position.y = .006; mo.scale.setScalar(2.2); mo.add(K.part('bat', 'moth'), a1, a2); g.add(mo);
    const stand = () => { const p = K.part('tools', 'post'), f = K.part('tools', 'foot'); p.scale.set(.55, 1, .55); g.add(p, f); return [p, f]; }, s1 = stand(), s2 = stand(); s1[0].scale.y = Y - .035; s2[0].scale.y = Y - .012; const NP = 3, po = Array.from({ length: NP }, () => pulse(s, g, 'x', 4, .016)), pb = Array.from({ length: NP }, () => pulse(s, g, 'x', 4, .016)), br = bracket(s, g, 0);
    const r = base({ g, slow: SL, f: () => +r.P.f, tau: .1, at: { bat: [X + XB - .02, Y + .20, 0], moth: [0, 0, 0], d: [0, 0, 0], pu: [0, 0, 0] }, own: {
      force: () => 1, es: () => r.P.f > 10000 ? .75 : .02, te: () => 2 * r.P.d / (r.P.V || 343), per: () => r.te() * SL + .45, end: () => T0 + NP * r.per() + .8, at0: k => T0 + k * r.per(), amp: t => { let e = 0; for (let k = 0; k < NP; k++) e = max(e, beat(t - r.at0(k), .07)); return e; }, recv: t => { let e = 0; for (let k = 0; k < NP; k++) e = max(e, beat(t - r.at0(k) - r.te() * SL, .09)); return e * r.es(); }, got: t => t > T0 + r.te() * SL,
      draw(t) { const xh = XB + HX, xm = xh + r.P.d * M, Cc = (r.P.V || 343) * M / SL, w = t * 2.6; ba.position.set(XB, Y + .010 * sin(w + 1.4), 0); ba.rotation.z = .05; const fl = .34 + .42 * sin(w); wr.rotation.x = -fl; wl.rotation.x = fl; wr.rotation.y = .10 * sin(w - 1.2); wl.rotation.y = -.10 * sin(w - 1.2); const wm = .35 + .75 * sin(t * 9); a1.rotation.x = -wm; a2.rotation.x = wm; mo.position.set(xm + .085, Y + .012 * sin(t * 1.9), 0); s1[0].position.x = s1[1].position.x = XB; s2[0].position.x = s2[1].position.x = xm + .085; r.pu = 0; for (let k = 0; k < NP; k++) { const q = t - r.at0(k), l = q * Cc, R0 = v => .020 + .20 * v; po[k].set(xh + l, Y + .015, 0, R0(l), q > 0 ? .95 * clamp(1 - (l - r.P.d * M) / .28, 0, 1) * (1 - .35 * min(1, l / 1.2)) : 0, false); const b = l - r.P.d * M; pb[k].set(xm - b, Y + .012, 0, .018 + .13 * max(0, b), q > 0 && b > 0 && b < r.P.d * M ? r.es() * (1.15 - .3 * b) : 0, true); } br.set(xh, xm, Y - .20, Y - .10, Y - .19); r.at.moth = [X + xm + .085, Y + .11, 0]; r.at.d = [X + (xh + xm) / 2, Y - .20, 0]; },
      tone: (e, t) => ['ping', max(e * .8, r.recv(t)), r.P.f > 10000 ? 2400 : 1000] } }); return r;
  };

  /* ---------- 5 · ultrasound in a steel block (1 cm = .04) ---------- */
  LAB.FLAWS = [[9, 4], [20, 7]];
  R.steel = (s, X) => {
    const g = group(s, X, .02), CM = .04, V = 5900, SL = 90000, YT = .70, DEEP2 = 10; contact(s, g, 'steel5'); g.add(K.part('steel5', 'table')); const sm = K.fresh('steelb'), sl = K.part('steel5', 'slab', { steelb: sm }), eg = K.part('steel5', 'edges'), pr = K.part('steel5', 'probe'); s.own.push(sm); g.add(sl, eg, pr); const hm = new T.MeshStandardMaterial({ color: 0xb01030, roughness: .5, emissive: 0x500010 }); s.own.push(hm); const fl = LAB.FLAWS.map(([x, d]) => { const o = K.mesh(new T.SphereGeometry(.028, 36, 24), hm, [-.56 + x * CM, YT - d * CM - .016, 0]); o.scale.set(1.1, .6, 3.6); g.add(o); return o; }), pu = pulse(s, g, 'y', 4, .010), pf = pulse(s, g, 'y', 4, .010); const cm = K.material('rubber'); let cb = null, cx = null;
    plate(s, g, 1.12, .026, 2048, [0, .284, .1815], (c, W, H) => { c.fillStyle = '#182c46'; for (let i = 0; i <= 28; i++) c.fillRect(clamp(i / 28 * W - 1.5, 0, W - 3), 0, 3, i % 5 ? 12 : 20); for (let i = 0; i <= 5; i++) LAB.txt(c, i * 5 + (i ? '' : ' cm'), max(44, i * 5 / 28 * W), H * .70, 28, '#182c46', 750); });
    const r = base({ g, slow: SL, f: () => 880, tau: .1, at: { pr: [0, 0, 0], pu: [0, 0, 0], fl: [0, 0, 0], sl: [X - .40, .34, .2] }, own: {
      force: () => 1, hit: () => { const q = (r.P.F || LAB.FLAWS).find(([x]) => abs(x - r.P.x) <= 1); return q ? [q[1], abs(q[0] - r.P.x) ? .55 : 1] : null; }, us: d => 2 * d / 100 / V * 1e6, sim: d => 2 * d / 100 / V * SL, dep: () => r.hit() ? r.hit()[0] : 10, tb: () => T0 + r.sim(r.dep()), end: () => T0 + r.sim(10) + 1.1, amp: t => beat(t - T0, .1), recv: t => r.hit() ? beat(t - r.tb(), .25) * r.hit()[1] : 0,
      draw(t) { const x = -.56 + r.P.x * CM, see = r.P.w === 'see', h = r.hit(); if (sm.transparent !== see) { sm.transparent = see; sm.opacity = see ? .20 : 1; sm.depthWrite = !see; sm.needsUpdate = true; } sl.children.forEach(m => { m.castShadow = true; m.renderOrder = see ? 6 : 0; }); eg.visible = see; fl.forEach((o, i) => { const q = (r.P.F || LAB.FLAWS)[i]; o.visible = see && !!q; if (q) o.position.set(-.56 + q[0] * CM, YT - q[1] * CM - .016, 0); }); pr.position.set(x, YT + .001, 0); if (cx !== x) { cx = x; if (cb) { g.remove(cb); cb.geometry.dispose(); } const c = new T.CatmullRomCurve3([[x, YT + .19, 0], [x, YT + .25, 0], [x + .05, YT + .30, -.04], [x * .5 + .30, YT + .24, -.16], [.62, YT - .06, -.24], [.72, .30, -.30], [.80, .012, -.36]].map(p => new T.Vector3(...p))); cb = K.mesh(new T.TubeGeometry(c, 90, .0075, 12), cm); g.add(cb); }
        const lp = max(0, t - T0) * V * 100 / SL, D1 = r.dep(), p = d => YT - d * CM; const op = see && t > T0 ? 1 : 0, back = lp > D1, l = back ? 2 * D1 - lp : lp; pu.set(x, p(l), 0, .040 + .002 * lp, op && lp < 2 * D1 ? h ? back ? .9 * h[1] : .95 : .95 : 0, back); const part = h && h[1] < 1 && lp > D1 && lp < 20; if (part) { const b2 = lp > 10; pf.set(x, p(b2 ? 20 - lp : lp), 0, .040 + .002 * lp, op * .5, b2); } else pf.set(0, 0, 0, .1, 0); r.lp = lp; r.at.pr = [X + x, YT + .20, .02]; r.at.pu = [X + x + .06, p(clamp(l, 1, 9)), .1]; r.at.fl = h ? [X + x, p(h[0]) - .03, .1] : [0, -9, 0]; },
      tone: (e, t) => ['ping', r.recv(t), 880] } }); return r;
  };
})();
/* ===== tabs ===== */
(function () {
  const LAB = window.LAB, F = LAB.fmt, vec = f => v => v.set(...f()), T0 = LAB.T0, C = LAB.C, { min, max, floor, round, abs, exp } = Math, OK = '#7fe0a0';
  const manual = () => LAB.app.mode === 'manual', opt = (v, label) => ({ v, label }), wipe = o => { for (const k in o) delete o[k]; }, W = 1.06, CAM = { target: [-.02, .56, 0], dir: [.10, .26, 1], w: 3.05, h: 1.66, wNarrow: 3.15, tNarrow: [.04, .60, 0] };
  const last = (got, n, none) => { const q = Object.values(got).slice(-n); return q.length ? q : [none]; }, keep = (got, k, row) => { if (!got[k]) got[k] = row; };

  /* ---------- 1 ---------- */
  LAB.tabs.push({
    nav: 'Echo', title: 'An echo is sound that comes back', startLabel: 'Clap', again: 'Clap again', table: true, tableTitle: 'Your measurements', hold: 1.6,
    explain: 'Two boards clap once in front of a cliff. First listen at real speed: the clap, then the echo. After that the same clap is shown again in silent slow motion, so you can follow the sound.',
    params: [{ key: 'd', type: 'range', label: 'Distance to the cliff', min: 10, max: 100, step: 5, fmt: v => v + ' m', def: 85, physical: true }],
    reads: [{ k: 'd', label: 'Distance', c: 'net' }, { k: 'w', label: 'Way there and back', c: 'cyan' }, { k: 't', label: 'Time to the echo', c: 'amber' }, { k: 'h', label: 'What you hear' }],
    steps: ['Turn the sound on and clap at 85 m. Listen for the echo.', 'Watch the slow replay: orange goes out, blue comes back.', 'Move the cliff to 40 m. Does the echo come sooner or later?', 'Find the shortest distance at which you still hear a separate echo.', 'Work out one distance yourself: 343 m/s × time ÷ 2.'],
    remember: ['An echo is sound reflected from a hard surface.', 'We hear it separately only if it comes at least about 0.1 s after the sound. In air this needs about 17 m.', 'Distance = speed × time ÷ 2, because sound goes there and back.'],
    auto: [{ set: { d: 85 }, say: '85 m: the echo comes back after about half a second.' }, { set: { d: 35 }, say: '35 m: the echo comes much sooner.' }, { set: { d: 10 }, say: '10 m: clap and echo melt together.' }],
    note: 'You hear the clap in real time. The replay is 8 × slower. The distance is to scale (scale on the front edge); boards, microphone and cliff are drawn larger. Air at 20 °C, sound at 343 m/s. The rings mark one narrow part of a sound that really spreads in all directions.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.cliff(s, -.42), mon = s.display(W, -.84, -.34), got = {}, sep = () => r.te() >= .1, back = () => r.u(s.t) >= r.te(), first = () => s.t > T0 + r.te();
      Object.assign(s, { cam: CAM, clear() { wipe(got); }, manual() { s.clear(); s.reset(); }, targets: () => [r.g],
        sync() { r.draw(s.t); const d = s.P.d, q = min(max(0, r.u(s.t)), r.te()); if (manual() && first()) keep(got, d, [d + ' m', F(r.te(), 3) + ' s', F(343 * r.te() / 2, 1) + ' m', sep() ? 'yes' : 'no']); LAB.board(mon, [F(q, 3), d, back()].join('|'), { title: s.t > T0 + 1.7 ? 'Echo timer · slow replay' : 'Echo timer', rows: [['Time since the clap', F(q, 3) + ' s', C.E], ['Sound has travelled', F(q * 343, 0) + ' m', C.K], ['Echo', back() ? 'ARRIVED' : s.t > T0 ? r.out ? 'GOING OUT' : 'COMING BACK' : 'READY', back() ? OK : C.M]], foot: back() ? `343 × ${F(r.te(), 3)} ÷ 2 = ${F(d, 0)} m` : 'distance = v × t ÷ 2', px: 42 }); },
        read: () => ({ r: { d: s.P.d + ' m', w: 2 * s.P.d + ' m', t: first() ? F(r.te(), 3) + ' s' : '–', h: first() ? sep() ? 'Clap, then echo' : 'One longer clap' : '–' }, table: { head: [{ t: 'Distance', c: 'net' }, { t: 'Time', c: 'amber' }, { t: 'v × t ÷ 2', c: 'teal' }, 'Separate echo?'], rows: last(got, 5, ['–', '–', '–', '–']) },
          verdict: s.t <= T0 ? ['equation', `The cliff is ${s.P.d} m away`, 'Predict: will you hear a separate echo?'] : !first() ? ['equation', 'The sound is on its way', 'It has to go to the cliff and back.'] : sep() ? ['equation rest', `Echo after ${F(r.te(), 3)} s`, `343 m/s × ${F(r.te(), 3)} s ÷ 2 = ${s.P.d} m. The ear hears clap and echo separately.`] : ['equation', `Echo after only ${F(r.te(), 3)} s`, 'This is less than 0.1 s. Clap and echo melt together.'] }),
        labels: [{ cls: 'gold', pr: 9, text: () => s.P.d + ' m', at: vec(() => r.at.d), lift: 10 }, { cls: 'amber', pr: 6, text: 'Clap boards', at: vec(() => r.at.src), lift: 14 }, { pr: 5, text: 'Cliff', at: vec(() => r.at.rock), lift: 10 }, { cls: 'teal', pr: 8, text: () => r.k > 0 && r.k < 1 && s.t > T0 + 1.7 ? r.out ? 'Sound' : 'Echo' : '', at: vec(() => r.at.pu), lift: 16 }] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 2 ---------- */
  LAB.tabs.push({
    nav: 'Reverberation', title: 'When a hall keeps on sounding', startLabel: 'Make the sound', again: 'Again', table: true, tableTitle: 'Your measurements', hold: 1.6,
    explain: 'In a hall, sound is reflected again and again by walls, floor and ceiling. The sound stays for a while after the source has stopped. This is reverberation. Soft things absorb sound and make it shorter.',
    params: [{ key: 's', type: 'choice', label: 'Sound', def: 'clap', physical: true, options: [opt('clap', 'One clap'), opt('words', '3 syllables')] }, { key: 'c', type: 'choice', label: 'Heavy curtains', def: 0, physical: true, options: [opt(0, 'None'), opt(1, 'Hung up')] }, { key: 'p', type: 'choice', label: 'Audience', def: 0, physical: true, options: [opt(0, 'Empty hall'), opt(1, 'Seats filled')] }],
    reads: [{ k: 'a', label: 'Absorption', c: 'cyan' }, { k: 't', label: 'Reverberation time', c: 'amber' }, { k: 'l', label: 'Level now', c: 'net' }, { k: 'q', label: 'Speech in this hall', c: 'teal' }],
    steps: ['Clap in the empty hall. How long can you hear it?', 'Watch the dots: each one is a small part of the sound, bouncing from wall to wall.', 'Hang up the curtains and clap again.', 'Fill the seats. People absorb sound too.', 'Choose 3 syllables. In which hall are they easiest to tell apart?'],
    remember: ['Reverberation: sound stays because of repeated reflections.', 'Too much of it makes speech unclear. Curtains, soft seats, carpets and people absorb sound.', 'Repeated reflection is also useful: a megaphone and a stethoscope guide sound along a tube, and curved ceilings spread it in a hall.'],
    auto: [{ set: { s: 'clap', c: 0, p: 0 }, say: 'Empty hall: the clap lasts for more than 3 seconds.' }, { set: { s: 'clap', c: 1, p: 1 }, say: 'Curtains and people: it fades in about 1 second.' }, { set: { s: 'words', c: 0, p: 0 }, say: 'Syllables run into each other.' }, { set: { s: 'words', c: 1, p: 1 }, say: 'Now each syllable stands out.' }],
    note: 'Sound and fading are in real time, but the dots fly 20 × slower than sound, or you could not follow them. Model hall 20 × 14 × 8 m. Time from Sabine’s rule T = 0.161 × V ÷ A with rounded absorption: hall 110 m², curtains 120 m², people 90 m². A fading of 60 dB counts as silence.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.hall(s, -.46), mon = s.display(.98, -.66, -.34), got = {}, end = () => r.last() + r.rt(), quiet = () => s.t >= T0 + end();
      Object.assign(s, { cam: { target: [-.02, .54, 0], dir: [.08, .44, 1], w: 3.0, h: 1.70, wNarrow: 3.15, tNarrow: [.04, .54, 0] }, clear() { wipe(got); }, manual() { s.clear(); s.reset(); }, targets: () => [r.g],
        sync() { r.draw(s.t); const T = r.rt(), u = s.t - T0; if (manual() && quiet()) got[s.P.c + '' + s.P.p] = 1; LAB.graph(mon, [floor(u * 14), s.done, JSON.stringify(s.P)].join('|'), { title: 'Sound level (dB) against time (s)', x: [0, 4.4], y: [-62, 6], xt: [0, 1, 2, 3, 4], yt: [-60, -40, -20, 0], fy: v => F(v, 0), c: C.P, f: v => v < u ? r.db(T0 + v) : -999, pts: quiet() ? [[end(), -60, C.E]] : [], foot: quiet() ? `Reverberation time ${F(T, 1)} s` : u > 0 ? 'fading by reflection and absorption' : 'ready' }); },
        read: () => { const T = r.rt(); return { r: { a: r.A() + ' m²', t: quiet() ? F(T, 1) + ' s' : '–', l: s.t <= T0 ? '–' : s.done || r.db(s.t) < -60 ? 'silent' : F(r.db(s.t), 0) + ' dB', q: !quiet() ? '–' : T > 2.5 ? 'very unclear' : T > 1.4 ? 'a little unclear' : 'clear' }, table: { head: ['Curtains', 'Audience', { t: 'Reverberation time', c: 'amber' }], rows: [[0, 0], [1, 0], [0, 1], [1, 1]].map(([c, p]) => [c ? 'yes' : 'no', p ? 'yes' : 'no', got[c + '' + p] ? F(.161 * 2240 / (110 + 120 * c + 90 * p), 1) + ' s' : '–']) },
          verdict: s.t <= T0 ? ['equation', 'The hall is quiet', 'Predict: how long will the sound stay?'] : !quiet() ? ['equation', 'The sound is fading', 'Every bounce takes away a part of it. Each absorbed dot disappears.'] : ['equation rest', `The sound stayed for ${F(T, 1)} s`, T > 2.5 ? 'Hard walls reflect almost everything. A speaker would be hard to understand.' : T > 1.4 ? 'Better, but still a little long for speech.' : 'About one second is good for speech.'] }; },
        labels: [{ cls: 'amber', pr: 9, text: 'Loudspeaker', at: vec(() => r.at.spk), lift: 12 }, { cls: 'cyan', pr: 7, text: () => s.P.c ? 'Curtains absorb' : 'Hard walls reflect', at: vec(() => s.P.c ? r.at.cur : r.at.wall), lift: 12 }, { cls: 'teal', pr: 6, text: () => s.P.p ? 'Audience absorbs' : '', at: vec(() => r.at.aud), lift: -6 }] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 3 ---------- */
  LAB.tabs.push({
    nav: 'Sonar', title: 'Measure the sea with an echo', startLabel: 'Send a ping', again: 'Send again', table: true, tableTitle: 'Your measurements', hold: 1.2,
    explain: 'SONAR means Sound Navigation And Ranging. The ship sends a pulse of ultrasound straight down. The sea floor reflects it. From the time to the echo the computer finds the depth. Many pings make a map.',
    params: [{ key: 'x', type: 'range', label: 'Position of the ship', min: 0, max: 10, step: 1, fmt: v => v * 100 + ' m', def: 5, physical: true }],
    reads: [{ k: 'x', label: 'Position', c: 'cyan' }, { k: 't', label: 'Time to the echo', c: 'amber' }, { k: 'w', label: 'Way there and back', c: 'net' }, { k: 'd', label: 'Depth', c: 'teal' }],
    steps: ['Send a ping at 500 m. Read the time.', 'Multiply by 1500 m/s and divide by two. This is the depth.', 'Move the ship and send a ping at every position.', 'Watch the map on the display. Where is the trench? Where is the underwater hill?', 'Why does a short time mean shallow water?'],
    remember: ['Sonar uses ultrasound echoes to find depth, submarines, wrecks and shoals of fish.', 'Sound travels about 1500 m/s in sea water, over 4 × faster than in air.', 'Depth = speed × time ÷ 2.'],
    auto: [{ set: { x: 1 }, say: 'Shallow water: the echo is back quickly.' }, { set: { x: 5 }, say: 'Over the trench the echo needs 0.6 s.' }, { set: { x: 8 }, say: 'An underwater hill: only 90 m deep.' }],
    note: 'Shown 5 × slower than real. Sea floor and distances are to scale, 1000 m along the route. The ship and the rings are drawn much larger. Sonar is mostly ultrasound, so a lower ping is played for you. The real beam is narrow but does spread a little.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.sonar(s, -.42), mon = s.display(W, -.80, -.34), got = {}, on = () => s.t >= r.tb();
      Object.assign(s, { cam: { target: [-.02, .56, 0], dir: [.10, .30, 1], w: 3.0, h: 1.66, wNarrow: 3.15, tNarrow: [.04, .60, 0] }, clear() { wipe(got); }, manual() { s.clear(); s.reset(); }, targets: () => [r.g],
        sync() { r.draw(s.t); const x = s.P.x; if (on()) got[x] = 1; const K = Object.keys(got).map(Number), u = min(max(0, (s.t - T0) / 5), r.te()); LAB.graph(mon, [K, x, F(u, 2), on()].join('|'), { title: 'Sea map: depth (m) against position (m)', x: [-60, 1060], y: [-500, 0], xt: [0, 200, 400, 600, 800, 1000], yt: [-500, -400, -300, -200, -100, 0], fy: v => String(-v), c: C.P, f: v => { const i = floor(v / 100), t = v / 100 - i; return got[i] && (got[i + 1] || t < .02) ? -((1 - t) * LAB.depth(i) + t * LAB.depth(min(10, i + 1))) : 999; }, pts: [...K.filter(i => i !== x).map(i => [i * 100, -LAB.depth(i), C.K]), ...(on() ? [[x * 100, -r.D(), C.E, r.D() + ' m', x > 7 ? -24 : 24]] : [])], foot: on() ? `1500 × ${F(r.te(), 2)} ÷ 2 = ${r.D()} m` : `time ${F(u, 2)} s` }); },
        read: () => ({ r: { x: s.P.x * 100 + ' m', t: on() ? F(r.te(), 2) + ' s' : '–', w: on() ? 2 * r.D() + ' m' : '–', d: on() ? r.D() + ' m' : '–' }, table: { head: [{ t: 'Position', c: 'cyan' }, { t: 'Time', c: 'amber' }, { t: '1500 × t ÷ 2', c: 'teal' }], rows: Array.from({ length: 11 }, (_, i) => got[i] ? [i * 100 + ' m', F(LAB.depth(i) / 750, 2) + ' s', LAB.depth(i) + ' m'] : [i * 100 + ' m', '–', '–']) },
          verdict: s.t <= T0 ? ['equation', 'The ship is in position', 'Predict: is the water deep or shallow here?'] : !on() ? ['equation', r.out ? 'The pulse sinks to the sea floor' : 'The echo rises to the ship', 'The clock is running.'] : ['equation rest', `Depth = 1500 m/s × ${F(r.te(), 2)} s ÷ 2 = ${r.D()} m`, 'The time counts for the way down and the way up, so we divide by two.'] }),
        labels: [{ cls: 'amber', pr: 7, text: 'Survey ship', at: vec(() => r.at.ship), lift: 18 }, { cls: 'gold', pr: 9, text: () => on() ? r.D() + ' m deep' : '', at: vec(() => r.at.d), lift: 0 }, { cls: 'teal', pr: 8, text: () => r.k > .02 && r.k < 1 ? r.out ? 'Pulse' : 'Echo' : '', at: vec(() => r.at.pu), lift: 0 }, { pr: 4, text: 'Sea floor', at: vec(() => r.at.bed), lift: 0 }] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 4 ---------- */
  LAB.tabs.push({
    nav: 'Bat', title: 'A bat sees with its ears', startLabel: 'Let the bat call', again: 'Call again', table: true, tableTitle: 'Your measurements', hold: 1.2,
    explain: 'A bat sends very short ultrasound calls and listens to the echoes. The time tells it how far away the moth is. This is echolocation. Dolphins and some whales use it too.',
    params: [{ key: 'd', type: 'range', label: 'Distance to the moth', min: 1, max: 4, step: .5, fmt: v => F(v, 1) + ' m', def: 3, physical: true }, { key: 'f', type: 'choice', label: 'Frequency of the call', def: 50000, physical: true, options: [opt(50000, '50 000 Hz'), opt(2000, '2000 Hz')] }],
    reads: [{ k: 'l', label: 'Wavelength', c: 'net' }, { k: 't', label: 'Time to the echo', c: 'amber' }, { k: 'd', label: 'Distance = v × t ÷ 2', c: 'teal' }, { k: 'e', label: 'Echo from the moth' }],
    steps: ['Let the bat call at 3 m. Orange is the call, blue is the echo.', 'Read the time in milliseconds. Work out the distance.', 'Bring the moth closer. What happens to the time?', 'Now try a call of 2000 Hz. Does the bat still find the moth?', 'Compare the wavelength with the size of the moth.'],
    remember: ['Echolocation: finding things by sending sound and hearing the echo.', 'Ultrasound is above 20 000 Hz. People cannot hear it.', 'Its wavelength is only a few millimetres, so even a small insect gives an echo.'],
    auto: [{ set: { d: 3, f: 50000 }, say: 'Call out, echo back: 17.5 ms for a moth 3 m away.' }, { set: { d: 1.5, f: 50000 }, say: 'Closer moth: the echo comes back in half the time.' }, { set: { d: 3, f: 2000 }, say: 'Long waves pass the small moth: almost no echo.' }],
    note: 'Shown 100 × slower than real; only the wing beats are not. The distance is to scale; bat, moth and rings are drawn larger. The stands only hold the models. You hear lower tones in place of ultrasound. Real echoes are far weaker than drawn. Air at 20 °C, sound at 343 m/s.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.bat(s, -.40), mon = s.display(W, -.84, -.34), got = {}, on = () => r.got(s.t), hi = () => s.P.f > 10000, ms = () => F(r.te() * 1000, 1), lam = () => hi() ? '6.9 mm' : '17 cm';
      Object.assign(s, { cam: { target: [.06, .60, 0], dir: [.30, .28, 1], w: 3.1, h: 1.6, wNarrow: 3.15, tNarrow: [.04, .62, 0] }, clear() { wipe(got); }, manual() { s.clear(); s.reset(); }, targets: () => [r.g],
        sync() { r.draw(s.t); const d = s.P.d; if (manual() && on()) keep(got, d + '|' + s.P.f, [F(d, 1) + ' m', s.P.f === 50000 ? '50 000 Hz' : '2000 Hz', hi() ? ms() + ' ms' : 'no echo', hi() ? F(d, 1) + ' m' : '–']); const k = min(2, max(0, floor((s.t - T0) / r.per()))), q = min(max(0, (s.t - r.at0(k)) / 100), r.te()) * 1000, a = q >= r.te() * 1000 - 1e-6; LAB.board(mon, [F(q, 1), k, d, s.P.f].join('|'), { title: 'Bat’s timer · call ' + (k + 1) + ' of 3', rows: [['Time since the call', F(q, 1) + ' ms', C.E], ['Wavelength', lam(), C.K], ['Echo', a ? hi() ? 'HEARD' : 'ALMOST NONE' : s.t > T0 ? 'LISTENING' : 'READY', a ? hi() ? OK : C.H : C.M]], foot: a ? hi() ? `343 × ${F(r.te(), 4)} ÷ 2 = ${F(d, 1)} m` : 'moth not found' : 'distance = v × t ÷ 2', px: 42 }); },
        read: () => ({ r: { l: lam(), t: on() ? hi() ? ms() + ' ms' : 'no clear echo' : '–', d: on() ? hi() ? F(s.P.d, 1) + ' m' : 'not known' : '–', e: on() ? hi() ? 'clear' : 'almost none' : '–' }, table: { head: ['Moth at', { t: 'Frequency', c: 'cyan' }, { t: 'Time', c: 'amber' }, { t: 'v × t ÷ 2', c: 'teal' }], rows: last(got, 5, ['–', '–', '–', '–']) },
          verdict: s.t <= T0 ? ['equation', 'The bat is hunting in the dark', 'Predict: how long does the echo need?'] : !on() ? ['equation', 'The call flies to the moth', 'The bat listens for the echo.'] : hi() ? ['equation rest', `Echo after ${ms()} ms`, `343 m/s × ${F(r.te(), 4)} s ÷ 2 = ${F(s.P.d, 1)} m. The bat knows where to fly.`] : ['equation', 'Almost no echo', 'The wave is 17 cm long, far bigger than the moth. It passes around the insect.'] }),
        labels: [{ cls: 'amber', pr: 7, text: 'Bat', at: vec(() => r.at.bat), lift: 18 }, { cls: 'cyan', pr: 7, text: 'Moth', at: vec(() => r.at.moth), lift: 14 }, { cls: 'gold', pr: 9, text: () => F(s.P.d, 1) + ' m', at: vec(() => r.at.d), lift: -14 }] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 5 ---------- */
  const US = d => 2 * d / .59;
  LAB.tabs.push({
    nav: 'Ultrasound', title: 'Look inside steel without cutting it', startLabel: 'Send a pulse', again: 'Send again', table: true, tableTitle: 'Your measurements', hold: 1.2,
    explain: 'A steel block may hide a small hollow. The probe on top sends ultrasound into the steel. The far side reflects it. A hollow reflects it too, but earlier. So the time shows where the fault is.',
    params: [{ key: 'x', type: 'range', label: 'Position of the probe', min: 3, max: 25, step: 1, fmt: v => v + ' cm', def: 9, physical: true }, { key: 'w', type: 'choice', label: 'Steel block', def: 'see', options: [opt('see', 'See-through'), opt('solid', 'Solid')] }],
    reads: [{ k: 'x', label: 'Position', c: 'cyan' }, { k: 't', label: 'First echo after', c: 'amber' }, { k: 'd', label: 'Reflected at depth', c: 'teal' }, { k: 'q', label: 'Result' }],
    steps: ['Make the block solid. From outside it looks perfect.', 'Move the probe along the top. Send a pulse at several positions.', 'Look for an echo that comes before the echo of the far side.', 'There are two hidden faults. Find position and depth of both.', 'Make the block see-through and check.'],
    remember: ['Ultrasound finds cracks and hollows in metal parts without breaking them.', 'Doctors use it in the same way: echoes from organs make a picture of the heart, of kidneys or of a baby before birth.', 'Depth = speed × time ÷ 2.'],
    auto: [{ set: { x: 14, w: 'see' }, say: 'Good steel: the echo comes from the far side.' }, { set: { x: 9, w: 'see' }, say: 'A hollow sends the echo back too early.' }, { set: { x: 20, w: 'solid' }, say: 'Even in a solid block the display shows the fault.' }],
    note: 'Shown 90 000 × slower than real. Block 28 × 9 × 10 cm, sound in steel about 5900 m/s. The hollow is drawn larger than most real faults. Ultrasound cannot be heard; the soft beep only marks an early echo. Extra weak echoes are left out.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.steel(s, -.42), mon = s.display(W, -.84, -.34), got = {}, on = () => s.t >= r.tb(), us = () => US(r.dep());
      Object.assign(s, { cam: { target: [.02, .56, 0], dir: [.16, .26, 1], w: 3.05, h: 1.62, wNarrow: 3.15, tNarrow: [.04, .60, 0] }, clear() { wipe(got); }, manual() { s.clear(); s.reset(); }, targets: () => [r.g], onParam: () => '',
        sync() { r.draw(s.t); const u = max(-1, (s.t - T0) / 90000 * 1e6), h = r.hit(), pk = (v, a, b) => a * exp(-(((v - b) / .55) ** 2)); if (manual() && on()) keep(got, s.P.x, [s.P.x + ' cm', F(us(), 1) + ' µs', F(r.dep(), 0) + ' cm', h ? 'fault' : 'good']); LAB.graph(mon, [F(u, 1), s.P.x, s.done].join('|'), { title: 'Echo strength against time (µs)', x: [-1.5, 40], y: [0, 1.12], xt: [0, 10, 20, 30, 40], yt: [0, 1], fy: v => v ? 'strong' : 'none', c: C.P, f: v => v > u ? 99 : min(1.1, .012 + pk(v, 1, 0) + (h ? pk(v, .85 * h[1], US(h[0])) : 0) + (h && h[1] === 1 ? 0 : pk(v, h ? .45 : .9, US(10)))), pts: on() ? [[us(), .012 + (h ? .85 * h[1] : .9), h ? C.H : C.K, F(us(), 1) + ' µs', h ? 24 : -24]] : [], foot: on() ? `5900 m/s × ${F(us(), 1)} µs ÷ 2 = ${F(r.dep(), 0)} cm` : 'first peak: the pulse goes in' }); },
        read: () => { const h = r.hit(); return { r: { x: s.P.x + ' cm', t: on() ? F(us(), 1) + ' µs' : '–', d: on() ? F(r.dep(), 0) + ' cm' : '–', q: on() ? h ? 'Fault inside' : 'Good steel' : '–' }, table: { head: [{ t: 'Position', c: 'cyan' }, { t: 'First echo', c: 'amber' }, { t: 'Depth', c: 'teal' }, 'Result'], rows: last(got, 6, ['–', '–', '–', '–']) },
          verdict: s.t <= T0 ? ['equation', 'The probe is ready', 'Good steel: the echo of the far side comes after 33.9 µs.'] : !on() ? ['equation', 'The pulse runs through the steel', 'Sound is about 17 × faster in steel than in air.'] : h ? ['equation', `Early echo: something is ${F(r.dep(), 0)} cm below the probe`, `5900 m/s × ${F(us() / 1e6, 7)} s ÷ 2 = ${F(r.dep() / 100, 2)} m.${h[1] < 1 ? ' Part of the pulse passes the edge of the fault, so the far side answers too.' : ''}`] : ['equation rest', 'Only the far side answers', 'The echo comes from 10 cm, the full height of the block. No fault here.'] }; },
        labels: [{ cls: 'amber', pr: 7, text: 'Ultrasound probe', at: vec(() => r.at.pr), lift: 8 }, { cls: 'net', pr: 8, text: () => s.P.w === 'see' && r.hit() && on() ? 'Hidden hollow' : '', at: vec(() => r.at.fl), lift: -16 }, { cls: 'cyan', pr: 5, text: 'Steel block', at: vec(() => r.at.sl), lift: 0 }] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 6 ---------- */
  const won = new Set(), KEYS = [1, 2, 3, 4, 5], ABC = ['A', 'B', 'C'], MIS = {
    1: { n: 'Cliff', g: 'cliff', X: -.42, P: { d: 85, V: 340 }, q: 'You clap and hear the echo from a cliff after 0.5 s. Sound travels at 340 m/s. How far away is the cliff?', o: ['170 m', '85 m', '680 m'], ok: 1, why: '340 m/s × 0.5 s = 170 m for the way there and back. Half of it is 85 m.', no: 'Speed × time gives the whole way of the sound. How much of it is the way to the cliff?' },
    2: { n: 'Hall', g: 'hall', X: -.46, P: { s: 'words', c: 0, p: 0 }, win: { s: 'words', c: 1, p: 0 }, q: 'In a school hall the words of the head teacher run into each other. What helps most?', o: ['A louder loudspeaker', 'Smooth tiles on the walls', 'Thick curtains on the walls'], ok: 2, why: 'Soft, thick cloth absorbs sound. The reverberation becomes shorter: listen to the difference.', no: 'The sound stays too long because the walls reflect it. What takes sound away?' },
    3: { n: 'Sea', g: 'sonar', X: -.42, P: { x: 5 }, q: 'A ship sends a sonar pulse. The echo comes back after 0.6 s. Sound travels 1500 m/s in sea water. How deep is the sea?', o: ['450 m', '900 m', '2500 m'], ok: 0, why: '1500 m/s × 0.6 s ÷ 2 = 450 m.', no: 'Multiply speed and time first. Then think of the way down and the way up.' },
    4: { n: 'Bat', g: 'bat', X: -.40, P: { d: 3.4, f: 50000, V: 340 }, q: 'A bat hears the echo of a moth 0.02 s after its call. Sound travels at 340 m/s. How far away is the moth?', o: ['6.8 m', '34 m', '3.4 m'], ok: 2, why: '340 m/s × 0.02 s ÷ 2 = 3.4 m.', no: '340 × 0.02 is the way there and back.' },
    5: { n: 'Steel', g: 'steel', X: -.42, P: { x: 14, w: 'solid', F: [[14, 5.9]] }, win: { x: 14, w: 'see', F: [[14, 5.9]] }, q: 'An echo from a fault in steel comes back after 20 µs (0.00002 s). Sound travels 5900 m/s in steel. How deep is the fault?', o: ['11.8 cm', '5.9 cm', '59 cm'], ok: 1, why: '5900 m/s × 0.00002 s = 0.118 m. Half of it is 0.059 m = 5.9 cm.', no: 'First find the whole way in metres. Halve it, then change it to centimetres.' }
  };
  LAB.tabs.push({
    nav: 'Challenge', title: 'Solve it with an echo', startLabel: 'Play the scene', again: 'Play it again', pips: 5, hold: 1.4, explain: 'Five short problems from this lab. Work them out on paper, then choose A, B or C. Play the scene as often as you like.',
    params: [{ key: 'k', type: 'choice', label: 'Problem', def: 1, physical: true, options: KEYS.map(v => opt(v, v + ' ' + MIS[v].n)) }, { key: 'ans', type: 'choice', label: 'Your answer', def: -1, options: ABC.map((q, i) => opt(i, q)) }, { key: 'go', type: 'pad', label: 'Continue', options: [opt('next', 'Next problem')] }],
    reads: [{ k: 'a', label: 'A' }, { k: 'b', label: 'B' }, { k: 'c', label: 'C' }, { k: 'y', label: 'Your answer', c: 'net' }],
    steps: ['Read the problem in the box below.', 'Find speed and time in the text.', 'Multiply, then divide by two. Check the units.', 'Choose A, B or C. Can you solve all five?'],
    remember: ['Distance = speed × time ÷ 2', 'Air: about 340 m/s · sea water: about 1500 m/s · steel: about 5900 m/s', 'Soft materials absorb sound and shorten reverberation.'],
    auto: KEYS.map(k => ({ set: { k, ans: -1 }, say: ['', 'Echo after half a second: how far is the cliff?', 'How can this hall become clearer?', 'How deep is the sea here?', 'How far away is the moth?', 'How deep is the hidden fault?'][k] })),
    note: 'Slow motion, except for the first clap and the hall. Every scene has its own scale and simplifications, as in tabs 1 to 5.',
    build() {
      const s = LAB.stage(), mon = s.display(W, -.84, -.34), m = () => MIS[s.P.k], good = () => s.P.ans === m().ok, rig = {}; for (const k of KEYS) { const q = MIS[k], r = rig[k] = LAB.rigs[q.g](s, q.X), st = r.start; r.start = () => st(s.P && good() && q.win || q.P); r.start(); r.draw(0); r.g.visible = false; } const cur = () => rig[s.P.k], show = () => { for (const k of KEYS) rig[k].g.visible = k === s.P.k; };
      const L = { 1: () => ['Cliff', cur().at.rock], 2: () => ['Loudspeaker', cur().at.spk], 3: () => ['Survey ship', cur().at.ship], 4: () => ['Bat', cur().at.bat], 5: () => ['Ultrasound probe', cur().at.pr] }, A = { 1: () => ['85 m', cur().at.d], 2: () => ['Curtains absorb', cur().at.cur], 3: () => ['450 m', cur().at.d], 4: () => ['3.4 m', cur().at.d], 5: () => ['5.9 cm deep', cur().at.fl] };
      Object.assign(s, { cam: { target: [-.02, .56, 0], dir: [.12, .34, 1], w: 3.05, h: 1.66, wNarrow: 3.15, tNarrow: [.04, .60, 0] }, passed: () => won, manual() { s.P.ans = -1; s.reset(); }, targets: () => [cur().g],
        onParam(k) { if (k === 'k') { s.P.ans = -1; s.reset(); return ''; } if (good()) won.add(s.P.k); return 'play'; }, action(k, a) { if (a === 'next') { s.P.k = s.P.k % 5 + 1; s.P.ans = -1; s.reset(); return 'stop'; } },
        sync() { const q = m(), g = good(); show(); cur().draw(s.t); LAB.board(mon, s.P.k + '|' + s.P.ans, { title: `Problem ${s.P.k}: ${q.n}`, rows: q.o.map((o, i) => [ABC[i], o, s.P.ans === i ? g ? OK : C.H : C.T]), foot: s.P.ans < 0 ? 'A, B or C?' : g ? 'CORRECT' : 'NOT YET' }); },
        read() { const q = m(); return { r: { a: q.o[0], b: q.o[1], c: q.o[2], y: s.P.ans < 0 ? 'Not yet' : ABC[s.P.ans] }, verdict: s.P.ans < 0 ? ['equation', `Problem ${s.P.k}: ${q.n}`, q.q] : good() ? ['equation rest', 'Correct', q.why] : ['equation', 'Not yet', q.no] }; },
        labels: [{ cls: 'amber', pr: 7, text: () => L[s.P.k]()[0], at: vec(() => L[s.P.k]()[1]), lift: 14 }, { cls: 'gold', pr: 9, text: () => good() ? A[s.P.k]()[0] : '', at: vec(() => A[s.P.k]()[1]), lift: 0 }] });
      return LAB.source(s, cur);
    }
  });
})();
/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['cliff', 'hall', 'sonar', 'bat', 'steel', 'challenge'];
  const A = LAB.app = { i: -1, tab: null, sim: null, mode: 'auto', playing: false, sc: 0, hold: 0, cache: [] };
  let ui = {}, lastUi = 0, visible = true;

  /* ---------- panel ---------- */
  const CLS = { amber: 'ground', cyan: 'moving', net: 'netf', teal: 'pote' };
  function card(p, title, cls) { const s = el('section', 'card' + (cls ? ' ' + cls : '')); s.append(el('h2', '', title)); p.append(s); return s; }
  function buildPanel() {
    const t = A.tab, sec = $(PAGES[A.i]), p = sec.querySelector('.panel');
    document.querySelectorAll('.lab').forEach(s => { s.hidden = s !== sec; }); sec.prepend($('stage')); // the one 3D view moves to the open page
    document.querySelectorAll('.panel').forEach(x => { x.textContent = ''; x.removeAttribute('id'); }); p.id = 'panel'; ui = { p: {}, v: {}, row: {} };
    const btn = (id, label, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (id) b.id = id; b.addEventListener('click', fn); return b; };
    const c = card(p, t.title, 'ctl'); c.append(el('p', '', t.explain));
    const ac = el('div', 'action'); ac.append(btn('play', 'Start', 'primary', A.play), btn('reset', 'Reset', '', A.reset), btn('mAuto', 'Auto', '', () => setMode('auto')), btn('mManual', 'Manual', '', () => setMode('manual')), btn('snd', 'Sound on', '', () => { LAB.sound.toggle(); syncUI(); })); c.append(ac);
    for (const q of t.params) {
      const r = el('div', 'control row'), id = 'p-' + q.key; ui.row[q.key] = r;
      if (q.type === 'range' || q.type === 'time') {
        const h = el('div', 'control-head'), l = el('label', '', q.label), o = el('output'), n = el('input'); l.htmlFor = id; o.htmlFor = id; h.append(l, o);
        Object.assign(n, { type: 'range', id, min: q.min, max: q.max, step: q.step }); n.addEventListener('input', () => user(q, +n.value)); r.append(h, n); ui.p[q.key] = { n, o };
      } else if (q.type === 'choice' || q.type === 'pad') {
        const h = el('div', 'control-head'), l = el('span', '', q.label), s = el('div', 'seg'); l.id = id; h.append(l); s.setAttribute('role', 'group'); s.setAttribute('aria-labelledby', id);
        const bs = q.options.map(o => { const b = btn('', o.label, '', () => user(q, o.v)); b._v = o.v; s.append(b); return b; }); r.append(h, s); ui.p[q.key] = q.type === 'pad' ? {} : { bs };
      } else { const b = btn('', q.label, 'act', () => user(q)); r.append(b); ui.p[q.key] = { b }; }
      c.append(r);
    }
    const m = card(p, 'Live readings'); ui.vs = el('div', 'equation'); ui.vt = el('p', 'verdict-text'); m.append(ui.vs, ui.vt);
    if (t.pips) { ui.pips = el('div', 'pips'); ui.pips.setAttribute('role', 'img'); for (let i = 0; i < t.pips; i++) ui.pips.append(el('span')); m.append(ui.pips); }
    const d = el('div', 'readings'); for (const q of t.reads) { const x = el('div', 'reading'), b = el('b', CLS[q.c] || ''); x.append(el('span', '', q.label), b); d.append(x); ui.v[q.k] = b; } m.append(d);
    if (t.table) { ui.tw = el('div', 'table-wrap'); card(p, t.tableTitle || 'Record').append(ui.tw); }
    const ol = el('ol'); t.steps.forEach(x => ol.append(el('li', '', x))); card(p, 'What to do').append(ol);
    const ul = el('ul'); t.remember.forEach(x => ul.append(el('li', '', x))); card(p, 'Remember', 'insight wide').append(ul);
  }
  const set = (e, s) => { if (e._s !== s) { e.textContent = s; e._s = s; } };
  function syncUI() {
    const s = A.sim, t = A.tab; if (!s) return;
    for (const q of t.params) {
      if (q.show) { const h = !q.show(s); if (ui.row[q.key].hidden !== h) ui.row[q.key].hidden = h; } // controls that this mission does not use
      const u = ui.p[q.key], v = q.type === 'time' ? s.t : s.P[q.key];
      if (u.n) { if (q.type === 'time' && s.tmax && +u.n.max !== s.tmax) u.n.max = s.tmax; if (document.activeElement !== u.n || +u.n.value !== v) u.n.value = v; const w = u.n.value + '|' + v; if (u._w !== w) { u._w = w; u.n.style.setProperty('--f', (v - q.min) / (u.n.max - q.min) * 100 + '%'); const x = q.fmt ? q.fmt(v) : LAB.fmt(v, q.dec === undefined ? 1 : q.dec) + ' ' + q.unit; set(u.o, x); u.n.setAttribute('aria-valuetext', x); } }
      if (u.bs) u.bs.forEach(b => { const p = String(b._v === v); if (b.getAttribute('aria-pressed') !== p) b.setAttribute('aria-pressed', p); });
    }
    const r = s.read(); for (const k in r.r) set(ui.v[k], r.r[k]);
    const c = r.verdict[0].startsWith('equation') ? r.verdict[0] : 'equation ' + r.verdict[0]; if (ui.vs.className !== c) ui.vs.className = c; set(ui.vs, r.verdict[1]); set(ui.vt, r.verdict[2]);
    if (r.table) { const key = JSON.stringify(r.table); if (ui.tk !== key) { ui.tk = key; const tb = el('table'), h = el('thead'), hr = el('tr'); r.table.head.forEach(x => { const e = el('th', CLS[x.c] || '', x.t === undefined ? x : x.t); e.scope = 'col'; hr.append(e); }); h.append(hr); const b = el('tbody'); r.table.rows.forEach(w => { const tr = el('tr'); w.forEach((x, i) => { const e = el(i ? 'td' : 'th', '', x); if (!i) e.scope = 'row'; tr.append(e); }); b.append(tr); }); tb.append(h, b); ui.tw.replaceChildren(tb); } }
    if (ui.pips) { const g = s.passed(); [...ui.pips.children].forEach((e, i) => { e.className = g.has(i + 1) ? 'ok' : ''; }); ui.pips.setAttribute('aria-label', g.size + ' of ' + t.pips + ' missions completed'); }
    set($('stateText'), (A.mode === 'auto' ? 'Auto' : 'Manual') + ', ' + (A.playing && !(s.live && s.done) ? 'running' : s.live && (s.done || A.mode === 'manual') ? 'live' : s.done ? 'finished' : s.t > 0 ? 'paused' : 'ready') + (['ready', 'finished'].includes(s.clock()) ? '' : ' · ' + s.clock()));
    set($('play'), A.playing ? 'Pause' : s.done && A.mode === 'manual' ? t.again : s.t > 0 ? 'Resume' : A.mode === 'manual' && lbl(t.startLabel) || 'Start');
    $('mAuto').setAttribute('aria-pressed', A.mode === 'auto'); $('mManual').setAttribute('aria-pressed', A.mode === 'manual');
    set($('snd'), LAB.sound.on ? 'Sound: on' : 'Sound: off'); $('snd').setAttribute('aria-pressed', LAB.sound.on);
    set($('caption'), A.mode === 'auto' ? t.auto[A.sc].say : '');
  }
  const lbl = q => typeof q === 'function' ? q(A.sim) : q;
  const refresh = () => { A.sim.sync(); E.dirty = true; syncUI(); };

  /* ---------- modes ---------- */
  /* Cross-fade between demos: a picture of the last frame fades out over the new one, so the view never goes dark. */
  const veilOff = () => { const v = $('veil'); v.style.transition = 'none'; v.style.opacity = 0; };
  function veil(fn) {
    if (reduced.matches) { fn(); return; } const v = $('veil'), g = $('gl'); let c = v.firstChild; if (!c) { c = el('canvas'); v.append(c); }
    E.render(); c.width = g.width; c.height = g.height; c.getContext('2d').drawImage(g, 0, 0); v.style.transition = 'none'; v.style.opacity = 1; void v.offsetWidth; fn(); E.render(); v.style.transition = ''; v.style.opacity = 0;
  }
  function scenario(i) { const s = A.sim; A.sc = i % A.tab.auto.length; A.hold = 0; s.auto = A.tab.auto[A.sc]; Object.assign(s.P, s.auto.set); s.reset(); s.snap && s.snap(); refresh(); }
  function setMode(m) { if (A.mode === m) return; A.mode = m; A.hold = 0; if (m === 'auto') { A.playing = true; scenario(0); } else { A.playing = false; A.sim.auto = null; A.sim.manual && A.sim.manual(); } refresh(); }
  const take = () => { const s = A.sim; if (A.mode === 'auto') { A.mode = 'manual'; A.playing = false; s.auto = null; s.manual && s.manual(); } };
  function user(q, v) { // any use of a control hands over to Manual mode
    const s = A.sim; if (v === 'touch') { // touch: the running vibration goes on until the pad arrives
      if (s.touchNow()) { A.mode = 'manual'; s.auto = null; A.playing = true; } else $('live').textContent = 'Start the sound first.'; refresh(); return; }
    if (q.key === 'v' && A.mode === 'auto') { A.mode = 'manual'; s.auto = null; } else take();
    if (q.type === 'pad') { if (s.action(q.key, v) === 'stop') A.playing = false; } else { s.P[q.key] = v; if (q.physical) { A.playing = false; s.reset(); } if (s.onParam && s.onParam(q.key) === 'play') { s.reset(); A.playing = true; } }
    refresh();
  }
  A.answer = (k, v) => user(A.tab.params.find(q => q.key === k), v);
  A.play = () => { const s = A.sim; if (A.playing) A.playing = false; else { if (s.done) { if (A.mode === 'auto') scenario(A.sc + 1); else s.reset(); } A.playing = true; } refresh(); };
  /* A click on the model starts it from the beginning. */
  A.strike = () => { const s = A.sim; take(); s.reset(); s.t = .2; A.playing = true; refresh(); };
  A.reset = () => { A.hold = 0; A.playing = false; if (A.mode === 'auto') scenario(0); else { A.sim.reset(); A.sim.clear && A.sim.clear(); } refresh(); };

  /* ---------- tabs ---------- */
  A.select = i => {
    if (i === A.i) return;
    $('msg').hidden = true; A.i = i; A.tab = LAB.tabs[i];
    [...$('tabs').children].forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    let c = A.cache.find(x => x.i === i);
    if (!c) { LAB.sound.hush(); const P = {}; A.tab.params.forEach(q => { if (q.def !== undefined) P[q.key] = q.def; }); const sim = A.tab.build(P), tp = sim.tap; sim.P = P; sim.tap = (hit, dist) => { if (tp && tp(hit, dist)) return; if (hit) A.strike(); }; c = { i, sim }; }
    A.cache = A.cache.filter(x => x.i !== i); A.cache.push(c); while (A.cache.length > 3) E.disposeSim(A.cache.shift().sim); // keep at most three scenes in memory
    A.sim = c.sim; LAB.sound.hush(); A.mode = 'auto'; A.playing = !reduced.matches; buildPanel();
    set($('note'), A.tab.note || ''); veilOff(); E.setSim(A.sim); scenario(0); E.render(); $('live').textContent = A.tab.title; const tb = $('tab-' + i), nv = $('tabs'); nv.scrollLeft = tb.offsetLeft - (nv.clientWidth - tb.offsetWidth) / 2;
  };

  /* ---------- loop ---------- */
  A.tick = dt => {
    const s = A.sim; if (!s) return;
    if (A.playing) {
      if (!s.done) { s.step(dt * (s.rate ? s.rate() : 1)); s.sync(); E.dirty = true; }
      if (s.done) { if (A.mode === 'manual') { A.playing = false; syncUI(); } else { A.hold += dt; if (A.hold > (A.tab.hold || 2.4)) (A.tab.noVeil ? f => f() : veil)(() => { if (A.mode === 'auto' && A.playing) scenario(A.sc + 1); }); } }
    }
    if (A.playing && !s.done) LAB.sound.play(...s.hear()); else LAB.sound.hush(); // you hear exactly the vibration that you see
    E.cameraTick(dt);
  };
  let last = 0;
  function frame(ts) {
    requestAnimationFrame(frame); const ms = ts - last; last = ts; if (A.hands) return; // hands: automated tests drive the clock
    if (document.hidden || !visible || !A.sim) { LAB.sound.hush(); return; }
    A.tick(Math.min(.08, ms / 1000));
    if (E.dirty) { E.render(); if (ms < 400) E.tune(ms); }
    if (ts - lastUi > 100 && A.playing) { lastUi = ts; syncUI(); }
  }
  A.syncUI = syncUI;

  /* ---------- start ---------- */
  async function start() {
    [...$('tabs').children].forEach((b, i) => b.addEventListener('click', () => A.select(i)));
    $('tabs').addEventListener('keydown', e => { const n = LAB.tabs.length, d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; let i = d ? (A.i + d + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1; if (i < 0) return; e.preventDefault(); A.select(i); $('tabs').children[i].focus(); });
    try { E.init($('gl'), $('stage'), $('labels')); } catch (err) { console.warn(err); const m = $('msg'); m.hidden = false; m.textContent = 'This lab needs WebGL to draw in 3D. Turn on hardware acceleration in your browser settings, or open the lab in a recent version of Chrome, Edge, Firefox or Safari.'; return; }
    if (!['dais', 'kit', 'tools', 'speakerfull', 'clap', 'cliff', 'hall', 'ship', 'bat', 'steel5'].every(k => window.LAB_ASSETS && LAB_ASSETS[k])) { const m = $('msg'); m.hidden = false; m.textContent = 'The laboratory could not be loaded. Keep the assets folder next to index.html.'; return; }
    $('zin').onclick = () => E.zoom(.8); $('zout').onclick = () => E.zoom(1.25); $('home').onclick = () => E.home();
    $('gl').addEventListener('keydown', e => { const f = { ArrowLeft: () => E.orbit(-.12, 0), ArrowRight: () => E.orbit(.12, 0), ArrowUp: () => E.orbit(0, -.08), ArrowDown: () => E.orbit(0, .08), '+': () => E.zoom(.8), '=': () => E.zoom(.8), '-': () => E.zoom(1.25), '0': () => E.home(), ' ': A.play }[e.key]; if (f) { e.preventDefault(); f(); } });
    new IntersectionObserver(x => { visible = x[x.length - 1].isIntersecting; E.dirty = true; }).observe($('stage'));
    document.addEventListener('visibilitychange', () => { E.dirty = true; if (document.hidden) LAB.sound.hush(); });
    A.select(0); A.ready = true; requestAnimationFrame(frame);
  }
  start();
})();
