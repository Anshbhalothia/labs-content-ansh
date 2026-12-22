/* Acceleration lab. Needs three.js r128 (three.min.js). Includes three.js r128 example add-ons (MIT). */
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

/* ===== lib/CopyShader ===== */
( function () {

	/**
 * Full-screen textured quad shader
 */
	var CopyShader = {
		uniforms: {
			'tDiffuse': {
				value: null
			},
			'opacity': {
				value: 1.0
			}
		},
		vertexShader:
  /* glsl */
  `

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
		fragmentShader:
  /* glsl */
  `

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;

		}`
	};

	THREE.CopyShader = CopyShader;

} )();

/* ===== lib/LuminosityHighPassShader ===== */
( function () {

	/**
 * Luminosity
 * http://en.wikipedia.org/wiki/Luminosity
 */

	const LuminosityHighPassShader = {
		shaderID: 'luminosityHighPass',
		uniforms: {
			'tDiffuse': {
				value: null
			},
			'luminosityThreshold': {
				value: 1.0
			},
			'smoothWidth': {
				value: 1.0
			},
			'defaultColor': {
				value: new THREE.Color( 0x000000 )
			},
			'defaultOpacity': {
				value: 0.0
			}
		},
		vertexShader:
  /* glsl */
  `

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
		fragmentShader:
  /* glsl */
  `

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			vec3 luma = vec3( 0.299, 0.587, 0.114 );

			float v = dot( texel.xyz, luma );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`
	};

	THREE.LuminosityHighPassShader = LuminosityHighPassShader;

} )();

/* ===== lib/Pass ===== */
( function () {

	class Pass {

		constructor() {

			// if set to true, the pass is processed by the composer
			this.enabled = true; // if set to true, the pass indicates to swap read and write buffer after rendering

			this.needsSwap = true; // if set to true, the pass clears its buffer before rendering

			this.clear = false; // if set to true, the result of the pass is rendered to screen. This is set automatically by EffectComposer.

			this.renderToScreen = false;

		}

		setSize( ) {}

		render( ) {

			console.error( 'THREE.Pass: .render() must be implemented in derived pass.' );

		}

	} // Helper for passes that need to fill the viewport with a single quad.


	const _camera = new THREE.OrthographicCamera( - 1, 1, 1, - 1, 0, 1 ); // https://github.com/mrdoob/three.js/pull/21358


	const _geometry = new THREE.BufferGeometry();

	_geometry.setAttribute( 'position', new THREE.Float32BufferAttribute( [ - 1, 3, 0, - 1, - 1, 0, 3, - 1, 0 ], 3 ) );

	_geometry.setAttribute( 'uv', new THREE.Float32BufferAttribute( [ 0, 2, 0, 0, 2, 0 ], 2 ) );

	class FullScreenQuad {

		constructor( material ) {

			this._mesh = new THREE.Mesh( _geometry, material );

		}

		dispose() {

			this._mesh.geometry.dispose();

		}

		render( renderer ) {

			renderer.render( this._mesh, _camera );

		}

		get material() {

			return this._mesh.material;

		}

		set material( value ) {

			this._mesh.material = value;

		}

	}

	THREE.FullScreenQuad = FullScreenQuad;
	THREE.Pass = Pass;

} )();

/* ===== lib/UnrealBloomPass ===== */
( function () {

	/**
 * UnrealBloomPass is inspired by the bloom pass of Unreal Engine. It creates a
 * mip map chain of bloom textures and blurs them with different radii. Because
 * of the weighted combination of mips, and because larger blurs are done on
 * higher mips, this effect provides good quality and performance.
 *
 * Reference:
 * - https://docs.unrealengine.com/latest/INT/Engine/Rendering/PostProcessEffects/Bloom/
 */

	class UnrealBloomPass extends THREE.Pass {

		constructor( resolution, strength, radius, threshold ) {

			super();
			this.strength = strength !== undefined ? strength : 1;
			this.radius = radius;
			this.threshold = threshold;
			this.resolution = resolution !== undefined ? new THREE.Vector2( resolution.x, resolution.y ) : new THREE.Vector2( 256, 256 ); // create color only once here, reuse it later inside the render function

			this.clearColor = new THREE.Color( 0, 0, 0 ); // render targets

			const pars = {
				minFilter: THREE.LinearFilter,
				magFilter: THREE.LinearFilter,
				format: THREE.RGBAFormat
			};
			this.renderTargetsHorizontal = [];
			this.renderTargetsVertical = [];
			this.nMips = 5;
			let resx = Math.round( this.resolution.x / 2 );
			let resy = Math.round( this.resolution.y / 2 );
			this.renderTargetBright = new THREE.WebGLRenderTarget( resx, resy, pars );
			this.renderTargetBright.texture.name = 'UnrealBloomPass.bright';
			this.renderTargetBright.texture.generateMipmaps = false;

			for ( let i = 0; i < this.nMips; i ++ ) {

				const renderTargetHorizonal = new THREE.WebGLRenderTarget( resx, resy, pars );
				renderTargetHorizonal.texture.name = 'UnrealBloomPass.h' + i;
				renderTargetHorizonal.texture.generateMipmaps = false;
				this.renderTargetsHorizontal.push( renderTargetHorizonal );
				const renderTargetVertical = new THREE.WebGLRenderTarget( resx, resy, pars );
				renderTargetVertical.texture.name = 'UnrealBloomPass.v' + i;
				renderTargetVertical.texture.generateMipmaps = false;
				this.renderTargetsVertical.push( renderTargetVertical );
				resx = Math.round( resx / 2 );
				resy = Math.round( resy / 2 );

			} // luminosity high pass material


			if ( THREE.LuminosityHighPassShader === undefined ) console.error( 'THREE.UnrealBloomPass relies on THREE.LuminosityHighPassShader' );
			const highPassShader = THREE.LuminosityHighPassShader;
			this.highPassUniforms = THREE.UniformsUtils.clone( highPassShader.uniforms );
			this.highPassUniforms[ 'luminosityThreshold' ].value = threshold;
			this.highPassUniforms[ 'smoothWidth' ].value = 0.01;
			this.materialHighPassFilter = new THREE.ShaderMaterial( {
				uniforms: this.highPassUniforms,
				vertexShader: highPassShader.vertexShader,
				fragmentShader: highPassShader.fragmentShader,
				defines: {}
			} ); // Gaussian Blur Materials

			this.separableBlurMaterials = [];
			const kernelSizeArray = [ 3, 5, 7, 9, 11 ];
			resx = Math.round( this.resolution.x / 2 );
			resy = Math.round( this.resolution.y / 2 );

			for ( let i = 0; i < this.nMips; i ++ ) {

				this.separableBlurMaterials.push( this.getSeperableBlurMaterial( kernelSizeArray[ i ] ) );
				this.separableBlurMaterials[ i ].uniforms[ 'texSize' ].value = new THREE.Vector2( resx, resy );
				resx = Math.round( resx / 2 );
				resy = Math.round( resy / 2 );

			} // Composite material


			this.compositeMaterial = this.getCompositeMaterial( this.nMips );
			this.compositeMaterial.uniforms[ 'blurTexture1' ].value = this.renderTargetsVertical[ 0 ].texture;
			this.compositeMaterial.uniforms[ 'blurTexture2' ].value = this.renderTargetsVertical[ 1 ].texture;
			this.compositeMaterial.uniforms[ 'blurTexture3' ].value = this.renderTargetsVertical[ 2 ].texture;
			this.compositeMaterial.uniforms[ 'blurTexture4' ].value = this.renderTargetsVertical[ 3 ].texture;
			this.compositeMaterial.uniforms[ 'blurTexture5' ].value = this.renderTargetsVertical[ 4 ].texture;
			this.compositeMaterial.uniforms[ 'bloomStrength' ].value = strength;
			this.compositeMaterial.uniforms[ 'bloomRadius' ].value = 0.1;
			this.compositeMaterial.needsUpdate = true;
			const bloomFactors = [ 1.0, 0.8, 0.6, 0.4, 0.2 ];
			this.compositeMaterial.uniforms[ 'bloomFactors' ].value = bloomFactors;
			this.bloomTintColors = [ new THREE.Vector3( 1, 1, 1 ), new THREE.Vector3( 1, 1, 1 ), new THREE.Vector3( 1, 1, 1 ), new THREE.Vector3( 1, 1, 1 ), new THREE.Vector3( 1, 1, 1 ) ];
			this.compositeMaterial.uniforms[ 'bloomTintColors' ].value = this.bloomTintColors; // copy material

			if ( THREE.CopyShader === undefined ) {

				console.error( 'THREE.UnrealBloomPass relies on THREE.CopyShader' );

			}

			const copyShader = THREE.CopyShader;
			this.copyUniforms = THREE.UniformsUtils.clone( copyShader.uniforms );
			this.copyUniforms[ 'opacity' ].value = 1.0;
			this.materialCopy = new THREE.ShaderMaterial( {
				uniforms: this.copyUniforms,
				vertexShader: copyShader.vertexShader,
				fragmentShader: copyShader.fragmentShader,
				blending: THREE.AdditiveBlending,
				depthTest: false,
				depthWrite: false,
				transparent: true
			} );
			this.enabled = true;
			this.needsSwap = false;
			this._oldClearColor = new THREE.Color();
			this.oldClearAlpha = 1;
			this.basic = new THREE.MeshBasicMaterial();
			this.fsQuad = new THREE.FullScreenQuad( null );

		}

		dispose() {

			for ( let i = 0; i < this.renderTargetsHorizontal.length; i ++ ) {

				this.renderTargetsHorizontal[ i ].dispose();

			}

			for ( let i = 0; i < this.renderTargetsVertical.length; i ++ ) {

				this.renderTargetsVertical[ i ].dispose();

			}

			this.renderTargetBright.dispose();

		}

		setSize( width, height ) {

			let resx = Math.round( width / 2 );
			let resy = Math.round( height / 2 );
			this.renderTargetBright.setSize( resx, resy );

			for ( let i = 0; i < this.nMips; i ++ ) {

				this.renderTargetsHorizontal[ i ].setSize( resx, resy );
				this.renderTargetsVertical[ i ].setSize( resx, resy );
				this.separableBlurMaterials[ i ].uniforms[ 'texSize' ].value = new THREE.Vector2( resx, resy );
				resx = Math.round( resx / 2 );
				resy = Math.round( resy / 2 );

			}

		}

		render( renderer, writeBuffer, readBuffer, deltaTime, maskActive ) {

			renderer.getClearColor( this._oldClearColor );
			this.oldClearAlpha = renderer.getClearAlpha();
			const oldAutoClear = renderer.autoClear;
			renderer.autoClear = false;
			renderer.setClearColor( this.clearColor, 0 );
			if ( maskActive ) renderer.state.buffers.stencil.setTest( false ); // Render input to screen

			if ( this.renderToScreen ) {

				this.fsQuad.material = this.basic;
				this.basic.map = readBuffer.texture;
				renderer.setRenderTarget( null );
				renderer.clear();
				this.fsQuad.render( renderer );

			} // 1. Extract Bright Areas


			this.highPassUniforms[ 'tDiffuse' ].value = readBuffer.texture;
			this.highPassUniforms[ 'luminosityThreshold' ].value = this.threshold;
			this.fsQuad.material = this.materialHighPassFilter;
			renderer.setRenderTarget( this.renderTargetBright );
			renderer.clear();
			this.fsQuad.render( renderer ); // 2. Blur All the mips progressively

			let inputRenderTarget = this.renderTargetBright;

			for ( let i = 0; i < this.nMips; i ++ ) {

				this.fsQuad.material = this.separableBlurMaterials[ i ];
				this.separableBlurMaterials[ i ].uniforms[ 'colorTexture' ].value = inputRenderTarget.texture;
				this.separableBlurMaterials[ i ].uniforms[ 'direction' ].value = UnrealBloomPass.BlurDirectionX;
				renderer.setRenderTarget( this.renderTargetsHorizontal[ i ] );
				renderer.clear();
				this.fsQuad.render( renderer );
				this.separableBlurMaterials[ i ].uniforms[ 'colorTexture' ].value = this.renderTargetsHorizontal[ i ].texture;
				this.separableBlurMaterials[ i ].uniforms[ 'direction' ].value = UnrealBloomPass.BlurDirectionY;
				renderer.setRenderTarget( this.renderTargetsVertical[ i ] );
				renderer.clear();
				this.fsQuad.render( renderer );
				inputRenderTarget = this.renderTargetsVertical[ i ];

			} // Composite All the mips


			this.fsQuad.material = this.compositeMaterial;
			this.compositeMaterial.uniforms[ 'bloomStrength' ].value = this.strength;
			this.compositeMaterial.uniforms[ 'bloomRadius' ].value = this.radius;
			this.compositeMaterial.uniforms[ 'bloomTintColors' ].value = this.bloomTintColors;
			renderer.setRenderTarget( this.renderTargetsHorizontal[ 0 ] );
			renderer.clear();
			this.fsQuad.render( renderer ); // Blend it additively over the input texture

			this.fsQuad.material = this.materialCopy;
			this.copyUniforms[ 'tDiffuse' ].value = this.renderTargetsHorizontal[ 0 ].texture;
			if ( maskActive ) renderer.state.buffers.stencil.setTest( true );

			if ( this.renderToScreen ) {

				renderer.setRenderTarget( null );
				this.fsQuad.render( renderer );

			} else {

				renderer.setRenderTarget( readBuffer );
				this.fsQuad.render( renderer );

			} // Restore renderer settings


			renderer.setClearColor( this._oldClearColor, this.oldClearAlpha );
			renderer.autoClear = oldAutoClear;

		}

		getSeperableBlurMaterial( kernelRadius ) {

			return new THREE.ShaderMaterial( {
				defines: {
					'KERNEL_RADIUS': kernelRadius,
					'SIGMA': kernelRadius
				},
				uniforms: {
					'colorTexture': {
						value: null
					},
					'texSize': {
						value: new THREE.Vector2( 0.5, 0.5 )
					},
					'direction': {
						value: new THREE.Vector2( 0.5, 0.5 )
					}
				},
				vertexShader: `varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,
				fragmentShader: `#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 texSize;
				uniform vec2 direction;

				float gaussianPdf(in float x, in float sigma) {
					return 0.39894 * exp( -0.5 * x * x/( sigma * sigma))/sigma;
				}
				void main() {
					vec2 invSize = 1.0 / texSize;
					float fSigma = float(SIGMA);
					float weightSum = gaussianPdf(0.0, fSigma);
					vec3 diffuseSum = texture2D( colorTexture, vUv).rgb * weightSum;
					for( int i = 1; i < KERNEL_RADIUS; i ++ ) {
						float x = float(i);
						float w = gaussianPdf(x, fSigma);
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset).rgb;
						diffuseSum += (sample1 + sample2) * w;
						weightSum += 2.0 * w;
					}
					gl_FragColor = vec4(diffuseSum/weightSum, 1.0);
				}`
			} );

		}

		getCompositeMaterial( nMips ) {

			return new THREE.ShaderMaterial( {
				defines: {
					'NUM_MIPS': nMips
				},
				uniforms: {
					'blurTexture1': {
						value: null
					},
					'blurTexture2': {
						value: null
					},
					'blurTexture3': {
						value: null
					},
					'blurTexture4': {
						value: null
					},
					'blurTexture5': {
						value: null
					},
					'dirtTexture': {
						value: null
					},
					'bloomStrength': {
						value: 1.0
					},
					'bloomFactors': {
						value: null
					},
					'bloomTintColors': {
						value: null
					},
					'bloomRadius': {
						value: 0.0
					}
				},
				vertexShader: `varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,
				fragmentShader: `varying vec2 vUv;
				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform sampler2D dirtTexture;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor(const in float factor) {
					float mirrorFactor = 1.2 - factor;
					return mix(factor, mirrorFactor, bloomRadius);
				}

				void main() {
					gl_FragColor = bloomStrength * ( lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
						lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
						lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv) +
						lerpBloomFactor(bloomFactors[3]) * vec4(bloomTintColors[3], 1.0) * texture2D(blurTexture4, vUv) +
						lerpBloomFactor(bloomFactors[4]) * vec4(bloomTintColors[4], 1.0) * texture2D(blurTexture5, vUv) );
				}`
			} );

		}

	}

	UnrealBloomPass.BlurDirectionX = new THREE.Vector2( 1.0, 0.0 );
	UnrealBloomPass.BlurDirectionY = new THREE.Vector2( 0.0, 1.0 );

	THREE.UnrealBloomPass = UnrealBloomPass;

} )();

/* ===== core/kit ===== */
/* Geometry, materials and SDF modelling toolkit. Every model in the lab is generated here at run time. */
(function () {
  const LAB = window.LAB = window.LAB || {};
  LAB.tabs = [];
  const T = THREE;
  const K = LAB.kit = {};
  /* r128 reads hex colours as linear light. Convert them from sRGB, as newer three.js versions do. */
  const rawHex = T.Color.prototype.setHex; T.Color.prototype.setHex = function (h) { return rawHex.call(this, h).convertSRGBToLinear(); };
  const clamp = K.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  K.lerp = (a, b, t) => a + (b - a) * t;
  K.smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  K.rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const memo = {};
  K.once = (key, make) => memo[key] || (memo[key] = make());

  /* ---------- number formatting ---------- */
  const minus = s => String(s).replace(/-/g, '−');
  LAB.fmt = (v, d = 1) => { const s = v.toFixed(d); return minus(+s === 0 ? s.replace('-', '') : s); };
  LAB.dirText = v => Math.abs(v) < .005 ? 'at rest' : LAB.fmt(Math.abs(v)) + ' m/s ' + (v > 0 ? '→' : '←');

  /* ---------- textures ---------- */
  K.canvasTex = (w, h, draw, o = {}) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    if (!o.data) t.encoding = T.sRGBEncoding;
    if (o.repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
    t.anisotropy = 8;
    return t;
  };
  function speckle(g, w, h, base, spread, n, seed, max = 2) {
    const r = K.rng(seed);
    g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const v = clamp(base + (r() - .5) * spread, 0, 255) | 0, s = .5 + r() * max;
      g.fillStyle = `rgba(${v},${v},${v},.7)`; g.fillRect(r() * w, r() * h, s, s);
    }
  }
  const grain = (name, base, spread, rep, max) => K.once('tx' + name, () => K.canvasTex(256, 256, (g, w, h) => speckle(g, w, h, base, spread, 9000, 7, max), { data: true, repeat: [rep, rep] }));
  const woodTex = tone => K.canvasTex(512, 512, (g, w, h) => {
    const r = K.rng(5); g.fillStyle = tone[0]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const y = r() * h, a = r() * .16; g.strokeStyle = (r() > .5 ? tone[1] : tone[2]); g.globalAlpha = a; g.lineWidth = .5 + r() * 2.5;
      g.beginPath(); const ph = r() * 6, am = 1 + r() * 4;
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / w * Math.PI * 2 + ph) * am);
      g.stroke();
    }
    g.globalAlpha = 1;
  }, { repeat: [1, 1] });

  /* ---------- materials (cached, shared between scenes) ---------- */
  const std = o => new T.MeshStandardMaterial(o), phy = o => new T.MeshPhysicalMaterial(o);
  const M = K.mat = {
    paint: c => K.once('paint' + c, () => phy({ color: c, metalness: .25, roughness: .38, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: .75 })),
    satin: c => K.once('satin' + c, () => std({ color: c, roughness: .55, metalness: .05 })),
    matte: c => K.once('matte' + c, () => std({ color: c, roughness: .92 })),
    cloth: c => K.once('cloth' + c, () => std({ color: c, roughness: .95, bumpMap: grain('cloth', 128, 120, 9, 1.4), bumpScale: .0015 })),
    skin: c => K.once('skin' + c, () => phy({ color: c, roughness: .55, clearcoat: .12, clearcoatRoughness: .6 })),
    metal: (c = 0xb9c0c6, r = .28) => K.once('metal' + c + r, () => std({ color: c, metalness: 1, roughness: r })),
    rubber: () => K.once('rubber', () => std({ color: 0x15171a, roughness: .82 })),
    dark: () => K.once('dark', () => std({ color: 0x101316, roughness: .6, metalness: .2 })),
    glow: (c, i = 1) => K.once('glow' + c + i, () => std({ color: 0x000000, emissive: c, emissiveIntensity: i, roughness: .6 })),
    glass: (c = 0xcfe6ee, op = .16) => K.once('glass' + c + op, () => phy({ color: c, roughness: .03, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: op, depthWrite: false, envMapIntensity: 1.6 })),
    asphalt: () => K.once('asphalt', () => std({ color: 0x3a3e43, roughness: .96, bumpMap: grain('asph', 128, 190, 1.2, 2.4), bumpScale: .006 })),
    concrete: (c = 0x8b8d8c) => K.once('conc' + c, () => std({ color: c, roughness: .9, bumpMap: grain('conc', 128, 90, .8, 3), bumpScale: .004 })),
    grass: () => K.once('grass', () => std({ color: 0x3c5a37, roughness: 1, bumpMap: grain('grass', 110, 255, 1.6, 4), bumpScale: .02 })),
    wood: () => K.once('wood', () => phy({ map: woodTex(['#6a4529', '#3b2413', '#9a6b42']), roughness: .5, clearcoat: .35, clearcoatRoughness: .3 })),
    bark: () => K.once('bark', () => std({ color: 0x5a4636, roughness: 1, bumpMap: grain('bark', 110, 255, 3, 5), bumpScale: .02 })),
    leaf: () => K.once('leaf', () => std({ vertexColors: true, roughness: .75, side: T.DoubleSide }))
  };

  /* ---------- geometry ---------- */
  function metricUV(g) { // planar UVs in metres, so textures keep one scale on every object
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (ay >= ax && ay >= az) { uv[2 * i] = x; uv[2 * i + 1] = z; } else if (az >= ax) { uv[2 * i] = x; uv[2 * i + 1] = y; } else { uv[2 * i] = z; uv[2 * i + 1] = y; }
    }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    return g;
  }
  K.metricUV = metricUV;
  K.rbox = (w, h, d, r = .02, s = 2) => {
    const n = s * 2 + 1, g = new T.BoxGeometry(1, 1, 1, n, n, n).toNonIndexed(), half = .5 / n;
    r = Math.min(r, w / 2, h / 2, d / 2);
    const bx = [w / 2 - r, h / 2 - r, d / 2 - r], p = g.attributes.position.array, nr = g.attributes.normal.array, v = new T.Vector3();
    for (let i = 0; i < p.length; i += 3) {
      const s3 = [Math.sign(p[i]), Math.sign(p[i + 1]), Math.sign(p[i + 2])];
      v.set(p[i] - s3[0] * half, p[i + 1] - s3[1] * half, p[i + 2] - s3[2] * half).normalize();
      for (let k = 0; k < 3; k++) { const c = v.getComponent(k); p[i + k] = bx[k] * s3[k] + c * r; nr[i + k] = c; }
    }
    return metricUV(g);
  };
  K.box = (w, h, d) => metricUV(new T.BoxGeometry(w, h, d));
  K.cyl = (r1, r2, h, s = 32) => new T.CylinderGeometry(r1, r2, h, s);
  K.lathe = (pts, s = 40) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), s);
  K.tube = (pts, r, seg = 40, rs = 10, closed = false, ten = .2) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed, 'catmullrom', ten), seg, r, rs, closed);
  K.extrude = (pts, depth, bevel = .01) => {
    const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
    const g = new T.ExtrudeGeometry(s, { depth: depth - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
    g.translate(0, 0, -depth / 2 + bevel); return metricUV(g);
  };
  K.mesh = (g, m, pos, rot, shadow = true) => {
    const o = new T.Mesh(g, m);
    if (pos) o.position.set(...pos); if (rot) o.rotation.set(...rot);
    o.castShadow = shadow; o.receiveShadow = true; return o;
  };

  /* Static parts are merged per material to keep draw calls low. */
  K.Batch = class {
    constructor() { this.m = new Map(); }
    add(g, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], noShadow) {
      const mx = new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(...scale));
      const key = mat.uuid + (noShadow ? 'n' : '');
      if (!this.m.has(key)) this.m.set(key, { mat, noShadow, list: [] });
      let q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(mx); this.m.get(key).list.push(q); return this;
    }
    build(parent) {
      for (const { mat, noShadow, list } of this.m.values()) {
        const out = new T.BufferGeometry();
        for (const [a, n] of [['position', 3], ['normal', 3], ['uv', 2]].concat(mat.vertexColors ? [['color', 3]] : [])) {
          const len = list.reduce((s, g) => s + g.attributes.position.count * n, 0), arr = new Float32Array(len); let o = 0;
          for (const g of list) { if (g.attributes[a]) arr.set(g.attributes[a].array, o); o += g.attributes.position.count * n; }
          out.setAttribute(a, new T.BufferAttribute(arr, n));
        }
        parent.add(K.mesh(out, mat, null, null, !noShadow && !mat.transparent));
      }
      return parent;
    }
  };

  /* ---------- signed distance fields, meshed with surface nets ---------- */
  const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
  const S = LAB.sdf = {
    smin: (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; },
    smax: (a, b, k) => -S.smin(-a, -b, k),
    ell: (x, y, z, cx, cy, cz, rx, ry, rz) => {
      x -= cx; y -= cy; z -= cz; const k0 = len3(x / rx, y / ry, z / rz), k1 = len3(x / rx / rx, y / ry / ry, z / rz / rz);
      return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1;
    },
    cap: (x, y, z, a, b, r1, r2 = r1) => {
      const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
      const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
      return len3(px - bx * h, py - by * h, pz - bz * h) - (r1 + (r2 - r1) * h);
    },
    box: (x, y, z, cx, cy, cz, hx, hy, hz, r = 0) => {
      const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r, qz = Math.abs(z - cz) - hz + r;
      return len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
    },
    poly: v => (x, y) => { // signed distance to a polygon
      let d = Infinity, s = 1;
      for (let i = 0, n = v.length, j = n - 1; i < n; j = i++) {
        const ex = v[j][0] - v[i][0], ey = v[j][1] - v[i][1], wx = x - v[i][0], wy = y - v[i][1];
        const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), bx = wx - ex * t, by = wy - ey * t;
        d = Math.min(d, bx * bx + by * by);
        const a = y >= v[i][1], b = y < v[j][1], c = ex * wy > ey * wx;
        if ((a && b && c) || (!a && !b && !c)) s = -s;
      }
      return s * Math.sqrt(d);
    },
    mesh(f, lo, hi, h) {
      const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = N, B = 6;
      const val = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => i + nx * (j + ny * k);
      const R = B * h * Math.sqrt(3) / 2 * 1.5 + h;
      for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
        const c = f(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h), far = Math.abs(c) > R;
        for (let c3 = k; c3 < Math.min(k + B, nz); c3++) for (let b = j; b < Math.min(j + B, ny); b++) for (let a = i; a < Math.min(i + B, nx); a++)
          val[id(a, b, c3)] = far ? c : f(lo[0] + a * h, lo[1] + b * h, lo[2] + c3 * h);
      }
      const pos = [], nor = [], idx = [], vmap = new Int32Array(val.length).fill(-1), e = h * .3;
      for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        let mask = 0; const v = [];
        for (let c = 0; c < 8; c++) { const q = val[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; v.push(q); if (q < 0) mask |= 1 << c; }
        if (!mask || mask === 255) continue;
        let x = 0, y = 0, z = 0, n = 0;
        for (let c = 0; c < 8; c++) for (let b = 1; b < 8; b <<= 1) {
          if (c & b) continue; const o = c | b; if ((v[c] < 0) === (v[o] < 0)) continue;
          const t = v[c] / (v[c] - v[o]); x += (c & 1) + (b === 1 ? t : 0); y += (c >> 1 & 1) + (b === 2 ? t : 0); z += (c >> 2) + (b === 4 ? t : 0); n++;
        }
        let px = lo[0] + (i + x / n) * h, py = lo[1] + (j + y / n) * h, pz = lo[2] + (k + z / n) * h, gx, gy, gz;
        for (let it = 0; it < 2; it++) {
          gx = f(px + e, py, pz) - f(px - e, py, pz); gy = f(px, py + e, pz) - f(px, py - e, pz); gz = f(px, py, pz + e) - f(px, py, pz - e);
          const l = len3(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
          if (it) break; const d = clamp(f(px, py, pz), -h * .5, h * .5); px -= gx * d; py -= gy * d; pz -= gz * d;
        }
        vmap[id(i, j, k)] = pos.length / 3; pos.push(px, py, pz); nor.push(gx, gy, gz);
      }
      const st = [1, nx, nx * ny];
      for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
        const o = id(i, j, k), s0 = val[o] < 0;
        for (let a = 0; a < 3; a++) {
          if (s0 === (val[o + st[a]] < 0)) continue;
          const u = st[(a + 1) % 3], w = st[(a + 2) % 3], q = [vmap[o], vmap[o - u], vmap[o - u - w], vmap[o - w]];
          if (q.some(t => t < 0)) continue;
          if (s0) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
      return metricUV(g);
    }
  };

  /* ---------- teaching glyphs ---------- */
  K.AMBER = 0xdc143c; K.CYAN = 0x1f74d6; K.WHITE = 0xe9eef0;
  /* Velocity arrow along ±x. Length is proportional to the speed it shows. */
  K.arrow = (color, r = .05) => {
    const g = new T.Group(), m = std({ color, emissive: color, emissiveIntensity: .55, roughness: .4 });
    const s = K.mesh(new T.CylinderGeometry(r, r, 1, 16), m, null, [0, 0, -Math.PI / 2], false), c = K.mesh(new T.ConeGeometry(r * 2.6, r * 6, 24), m, null, [0, 0, -Math.PI / 2], false);
    g.add(s, c);
    g.setLen = L => { const a = Math.abs(L), hd = r * 6; g.visible = a > .02; if (!g.visible) return; const k = Math.min(1, a / (hd * 1.4)); const sh = Math.max(a - hd * k, .001); s.scale.set(k, sh, k); s.position.x = sh / 2; c.scale.setScalar(k); c.position.x = sh + hd * k / 2; g.rotation.y = L < 0 ? Math.PI : 0; };
    g.setLen(1); return g;
  };
  /* Dimension line between two x-positions. */
  K.dim = (color, r = .025, tick = .22) => {
    const g = new T.Group(), m = std({ color, emissive: color, emissiveIntensity: .6, roughness: .4 });
    const s = K.mesh(new T.CylinderGeometry(r, r, 1, 10), m, null, [0, 0, Math.PI / 2], false), a = K.mesh(K.box(r * 1.6, tick, r * 1.6), m, null, null, false), b = a.clone(), c = K.mesh(new T.ConeGeometry(r * 3, r * 8, 16), m, null, null, false);
    g.add(s, a, b, c);
    g.set = (x0, x1) => { const L = Math.abs(x1 - x0), sg = Math.sign(x1 - x0) || 1; s.scale.y = Math.max(L, .001); s.position.x = (x0 + x1) / 2; a.position.x = x0; b.position.x = x1; c.visible = L > r * 12; c.position.x = x1 - sg * r * 4; c.rotation.z = -sg * Math.PI / 2; };
    return g;
  };
  const tilt = (g, h) => { g.translate(0, h / 2, 0); g.rotateX(-.75); return g; }; // leans back so the numbers face the viewer
  /* Metre scale strip. o.zero moves the zero mark away from the middle. */
  K.scale = (half, css, o = {}) => {
    const u = o.unit || 1, dec = o.dec || 0, every = o.every || 2, px = Math.min(110, 4096 / (2 * half)), w = Math.round(2 * half * px), ht = o.h || .5, H = Math.round(ht / u * px);
    const tx = K.canvasTex(w, H, g => {
      g.fillStyle = css; g.fillRect(0, 0, w, H); g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, Math.max(2, H * .04));
      g.font = `600 ${H * .5}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      for (let i = -half; i <= half; i++) { const x = (i + half) * px, big = i % every === 0; g.fillRect(x - 1, 0, i === 0 ? 4 : 2, H * (big ? .36 : .2)); if (big && Math.abs(i) < half) { const v = i - (o.zero || 0); g.fillText((v < 0 ? '−' : '') + (Math.abs(v) * u).toFixed(dec), x, H * .9); } }
    });
    const m = K.mesh(tilt(new T.PlaneGeometry(2 * half * u, ht), ht), std({ map: tx, color: 0xa8a8a8, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .12, roughness: .8 }), null, null, false);
    return m;
  };
})();

/* ===== core/engine ===== */
/* One renderer for all tabs: scene pass (one or two frames of reference), bloom, ACES tone mapping. */
(function () {
  const T = THREE, K = LAB.kit, E = LAB.engine = { dirty: true, adaptive: true, stats: {} };
  let barH = 0, lvl = 0, R, cam, ctl, rt, bloom, quad, canvas, box, overlay, sim = null, W = 1, H = 1, pr = 1, bloomOn = true, envRT, zoomTo = null, flying = null, moved = false;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const v = new T.Vector3();

  function envScene() { // studio softboxes, used only for reflections
    const s = new T.Scene(), add = (c, i, w, h, p) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){gl_FragColor=vec4(mix(vec3(.05,.055,.055),vec3(.26,.31,.34),smoothstep(-.3,1.,p.y)),1.);\n#include <encodings_fragment>\n}' })));
    add(0xfff1dc, 7, 9, 5, [6, 10, 7]); add(0xd6ecff, 4, 3, 10, [-12, 5, 4]); add(0xffffff, 3, 14, 2, [0, 9, -11]); add(0xffe2bd, 2, 2, 7, [13, 3, -3]);
    return s;
  }
  E.init = (cv, stage, ov) => {
    canvas = cv; box = stage; overlay = ov;
    R = E.renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    R.setClearColor(0, 0); R.toneMapping = T.NoToneMapping; R.outputEncoding = T.LinearEncoding;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.info.autoReset = false;
    pr = Math.min(devicePixelRatio || 1, 1.5);
    const pm = new T.PMREMGenerator(R), es = envScene(); envRT = pm.fromScene(es, .03); pm.dispose(); es.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    cam = E.camera = new T.PerspectiveCamera(28, 1, .1, 400);
    ctl = E.controls = new T.OrbitControls(cam, canvas);
    ctl.enableDamping = true; ctl.dampingFactor = .09; ctl.rotateSpeed = .6; ctl.panSpeed = .7; ctl.zoomSpeed = .7;
    ctl.addEventListener('start', () => { moved = true; zoomTo = null; flying = null; });
    ctl.addEventListener('change', () => { E.dirty = true; });
    const two = R.capabilities.isWebGL2;
    rt = new (two ? T.WebGLMultisampleRenderTarget : T.WebGLRenderTarget)(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat });
    bloom = new T.UnrealBloomPass(new T.Vector2(64, 64), .07, .4, 1.9);
    [bloom.renderTargetBright].concat(bloom.renderTargetsHorizontal, bloom.renderTargetsVertical).forEach(t => { t.texture.type = T.HalfFloatType; });
    Object.assign(bloom.materialCopy, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); // glow must not hide the backdrop
    quad = new T.FullScreenQuad(new T.ShaderMaterial({
      uniforms: { t: { value: rt.texture }, exposure: { value: 1.08 }, split: { value: 0 } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float exposure,split;
        vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
        vec3 aces(vec3 c){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);return clamp(B*fit(A*(c*exposure/.6)),0.,1.);}
        void main(){vec4 s=texture2D(t,u);float a=clamp(s.a,0.,1.);vec3 c=aces(s.rgb/max(a,.002));vec2 q=u;if(split>.5)q.y=fract((1.-q.y)*split);q-=.5;
        c=mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308))));
        vec3 bg=mix(vec3(1.),vec3(.933,.953,.976),clamp((length(vec2(q.x,q.y+(split>.5?0.:.0)))*1.42-.05)/.95,0.,1.));c=mix(bg,c,a);
        c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`
    }));
    new ResizeObserver(() => E.resize()).observe(box);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); E.lost = true; document.body.classList.add('gl-lost'); });
    canvas.addEventListener('webglcontextrestored', () => { E.lost = false; document.body.classList.remove('gl-lost'); E.dirty = true; });
    E.resize();
  };
  /* A scene with the shared studio light rig. span = width in metres that shadows must cover. */
  E.stage = (span, o = {}) => {
    const s = new T.Scene(); s.environment = envRT.texture; s.background = o.space ? new T.Color(0x01040c) : null; // otherwise the page's light backdrop shows
    if (!o.space) {
      s.add(new T.HemisphereLight(0xbfd6e2, 0x2a2620, .28));
      const k = new T.DirectionalLight(0xffe7c8, 1.75), L = span; k.position.set(-L * .35, L * .8, L * .45); k.castShadow = true;
      k.shadow.mapSize.set(2048, 2048); const c = k.shadow.camera; c.left = -L * .62; c.right = L * .62; c.top = L * .4; c.bottom = -L * .4; c.near = L * .1; c.far = L * 2; k.shadow.bias = -.0004; k.shadow.normalBias = L * .0012; k.shadow.radius = 3;
      const r = new T.DirectionalLight(0x9fd4f0, .7); r.position.set(L * .5, L * .4, -L * .7); s.add(k, r);
    }
    const root = new T.Group(); s.add(root); return { scene: s, root };
  };
  const plain = s => s.scene.traverse(o => { if (o.isDirectionalLight) o.castShadow = false; });
  E.setSim = s => { sim = s; if (s && lvl > 2) plain(s); overlay.textContent = ''; moved = false; if (s) { s.labels.forEach(l => { l.els = null; }); E.home(true); } E.dirty = true; };
  const insets = () => H < 420 ? [42, 44] : [40, 48];
  function homePose() {
    const c = sim.cam, n = sim.views ? sim.views.length : 1, h = n > 1 ? (H - barH) / n : H, [a, b] = n > 1 ? [8, 4] : insets(), asp = W / h, tv = Math.tan(cam.fov * Math.PI / 360);
    const narrow = K.clamp((1.25 - W / H) / .6, 0, 1), w = K.lerp(c.w, c.wNarrow || c.w, narrow);
    const d = Math.max(w / 2 / (tv * asp), c.h / 2 / (tv * (h - a - b) / h));
    const t = new T.Vector3(...c.target); return { t, p: new T.Vector3(...c.dir).normalize().multiplyScalar(d).add(t), d };
  }
  E.home = now => {
    if (!sim) return; const q = homePose(); moved = false; zoomTo = null;
    ctl.minDistance = q.d * (sim.cam.min || .3); ctl.maxDistance = q.d * (sim.cam.max || 1.6); ctl.maxPolarAngle = sim.cam.maxPolar || 1.48; ctl.minPolarAngle = .12;
    cam.near = q.d * .02; cam.far = q.d * 12; cam.updateProjectionMatrix();
    if (now || reduced()) { ctl.target.copy(q.t); cam.position.copy(q.p); ctl.update(); flying = null; } else flying = { u: 0, p0: cam.position.clone(), t0: ctl.target.clone(), ...q };
    E.dirty = true;
  };
  E.zoom = k => { moved = true; flying = null; const d = cam.position.distanceTo(ctl.target); zoomTo = K.clamp((zoomTo || d) * k, ctl.minDistance, ctl.maxDistance); E.dirty = true; };
  E.orbit = (da, dp) => { moved = true; flying = null; const o = cam.position.clone().sub(ctl.target), s = new T.Spherical().setFromVector3(o); s.theta += da; s.phi = K.clamp(s.phi + dp, ctl.minPolarAngle, ctl.maxPolarAngle); cam.position.copy(ctl.target).add(o.setFromSpherical(s)); E.dirty = true; };
  E.resize = () => {
    if (!R) return; const r = box.getBoundingClientRect(); W = Math.max(2, Math.round(r.width)); H = Math.max(2, Math.round(r.height)); 
    R.setPixelRatio(pr); R.setSize(W, H, false); const w = Math.round(W * pr), h = Math.round(H * pr); rt.setSize(w, h); bloom.setSize(w >> 1, h >> 1);
    if (sim && !moved) E.home(true); E.dirty = true;
  };
  E.cameraTick = dt => {
    if (flying) { flying.u = Math.min(1, flying.u + dt / .6); const k = K.smooth(flying.u); cam.position.lerpVectors(flying.p0, flying.p, k); ctl.target.lerpVectors(flying.t0, flying.t, k); if (flying.u >= 1) flying = null; E.dirty = true; }
    if (zoomTo) { const o = cam.position.clone().sub(ctl.target), d = o.length(), n = reduced() ? zoomTo : d + (zoomTo - d) * Math.min(1, dt * 9); cam.position.copy(ctl.target).add(o.setLength(n)); if (Math.abs(n - zoomTo) < zoomTo * .002) zoomTo = null; E.dirty = true; }
    if (sim) { const p = sim.cam.pan || sim.cam.w * .3, c = sim.cam.target, t = ctl.target, ox = t.x, oy = t.y, oz = t.z; t.set(K.clamp(ox, c[0] - p, c[0] + p), K.clamp(oy, Math.max(c[1] - p * .3, sim.cam.floor || -9), c[1] + p * .5), K.clamp(oz, c[2] - p * .5, c[2] + p * .5)); cam.position.x += t.x - ox; cam.position.y += t.y - oy; cam.position.z += t.z - oz; }
    ctl.update();
  };
  E.render = () => {
    if (!sim || E.lost) return; const n = sim.views ? sim.views.length : 1, w = rt.width, h = rt.height; R.info.reset();
    const Hs = n > 1 ? H - barH : H; // split views stop above the control bar
    cam.aspect = W / (Hs / n);
    if (n === 1) { const [a, b] = insets(); cam.setViewOffset(W, H, 0, (b - a) / 2, W, H); } else cam.clearViewOffset();
    cam.updateProjectionMatrix(); R.setRenderTarget(rt); rt.scissorTest = false; R.clear();
    const hh = Math.floor(h * Hs / H / n), auto = R.autoClear; R.autoClear = n === 1;
    for (let i = 0; i < n; i++) {
      if (n > 1) { rt.viewport.set(0, h - hh * (i + 1), w, hh); rt.scissor.copy(rt.viewport); rt.scissorTest = true; } else rt.viewport.set(0, 0, w, h);
      R.setRenderTarget(rt);
      if (sim.view) sim.view(i);
      if (n > 1) R.clear();
      R.render(sim.scene, cam); layoutLabels(i, n, Hs);
    }
    rt.scissorTest = false; rt.viewport.set(0, 0, w, h); R.autoClear = false;
    if (bloomOn) bloom.render(R, null, rt, 0, false);
    R.autoClear = auto; quad.material.uniforms.t.value = rt.texture; quad.material.uniforms.split.value = n > 1 ? H / hh * pr : 0;
    R.setRenderTarget(null); quad.render(R);
    E.stats.calls = R.info.render.calls; E.stats.tris = R.info.render.triangles; E.dirty = false;
  };
  /* Labels are DOM text so they stay sharp; they are pushed apart when they would overlap. */
  function layoutLabels(view, n, Hs) {
    const h = Hs / n, y0 = h * view, act = [];
    for (const l of sim.labels) {
      if (!l.els) l.els = [];
      let e = l.els[view];
      if (!e) { e = l.els[view] = document.createElement('div'); e.className = 'lb ' + (l.cls || ''); e.innerHTML = '<b></b><i></i>'; overlay.appendChild(e); e._t = null; }
      const txt = typeof l.text === 'function' ? l.text(view) : l.text; let show = !!txt && (!l.show || l.show(view));
      if (show) { l.at(v, view); v.project(cam); show = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.0; }
      if (e._s !== show) { e.style.display = show ? '' : 'none'; e._s = show; }
      if (!show) continue;
      if (e._t !== txt) { e.firstChild.textContent = txt; e._t = txt; e._w = e.offsetWidth; e._h = e.firstChild.offsetHeight; }
      const x = (v.x * .5 + .5) * W, y = (-v.y * .5 + .5) * h; act.push({ e, x, y, w: e._w, h: e._h, pr: l.pr || 0, lift: l.lift === undefined ? 12 : l.lift });
    }
    act.sort((a, b) => b.pr - a.pr || b.y - a.y); const put = [];
    for (const a of act) {
      const cx = K.clamp(a.x, a.w / 2 + 6, W - a.w / 2 - 6); let ty = a.y - a.lift - a.h, tries = 0, hit;
      const min = n > 1 ? (h < 150 ? 4 : 30) : 44;
      do { hit = put.find(p => Math.abs(p.cx - cx) < (p.w + a.w) / 2 + 4 && ty < p.ty + p.h + 3 && ty + a.h + 3 > p.ty); if (hit) ty = hit.ty - a.h - 4; } while (hit && ++tries < 12);
      if (ty < min) { ty = min; if (put.some(p => Math.abs(p.cx - cx) < (p.w + a.w) / 2 + 4 && ty < p.ty + p.h + 3 && ty + a.h + 3 > p.ty)) { a.e.style.display = 'none'; a.e._s = false; continue; } } // no room: the more important label stays
      put.push({ cx, w: a.w, h: a.h, ty });
      a.e.style.transform = `translate(${(cx - a.w / 2).toFixed(1)}px,${(y0 + ty).toFixed(1)}px)`;
      const L = a.y - ty - a.h, i = a.e.lastChild; i.style.height = Math.max(0, L).toFixed(0) + 'px'; i.style.left = K.clamp(a.x - cx + a.w / 2, 4, a.w - 4).toFixed(0) + 'px';
    }
  }
  /* Step quality down on slow devices instead of dropping frames. */
  let acc = 0, cnt = 0;
  E.tune = ms => { if (!E.adaptive) return; acc += ms; if (++cnt < 45) return; const a = acc / cnt; acc = cnt = 0; if (a > 34 && lvl < 3) { lvl++; if (lvl === 1) { pr = Math.min(pr, 1); E.resize(); } if (lvl === 2) bloomOn = false; if (lvl === 3) { pr = .75; plain(sim); E.resize(); } } E.stats.level = lvl; };
  E.disposeSim = s => { s.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k] && m[k].isTexture && k !== 'envMap') m[k].dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); if (o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } }); };
})();

/* ===== models/people ===== */
/* Articulated people, 1.7 m tall, facing +x. Feet are placed by inverse kinematics so they do not slide. */
(function () {
  const K = LAB.kit, S = LAB.sdf, M = K.mat, T = THREE;
  const TH = .425, SH = .415, AN = .085, HIP = .9;
  const G = {
    head: () => K.once('g-head', () => S.mesh((x, y, z) => {
      let d = S.ell(x, y, z, -.008, .125, 0, .094, .105, .076);
      d = S.smin(d, S.ell(x, y, z, .022, .062, 0, .062, .062, .054), .05);
      d = S.smin(d, S.cap(x, y, z, [.086, .118, 0], [.106, .092, 0], .007, .013), .022);
      d = S.smin(d, S.ell(x, y, z, .083, .055, 0, .010, .008, .022), .014);
      const az = Math.abs(z); d = S.smax(d, -S.ell(x, y, az, .098, .124, .033, .018, .013, .02), .016);
      d = S.smin(d, S.ell(x, y, az, -.012, .108, .078, .017, .029, .009), .008);
      return S.smin(d, S.cap(x, y, z, [-.022, -.1, 0], [-.012, .05, 0], .05, .046), .03);
    }, [-.13, -.13, -.11], [.14, .25, .11], .0085)),
    short: () => K.once('g-short', () => S.mesh((x, y, z) => S.smax(S.ell(x, y, z, -.016, .137, 0, .104, .112, .086), .07 + x * .95 - (y - .125) * .95 + Math.max(0, .06 - y) * 1.5 - .055, .018), [-.14, 0, -.11], [.13, .28, .11], .0085)),
    long: () => K.once('g-long', () => S.mesh((x, y, z) => {
      let d = S.smax(S.ell(x, y, z, -.016, .135, 0, .107, .116, .092), .05 + x * 1.0 - (y - .125) * .8 - .05, .02);
      return S.smin(d, S.box(x, y, z, -.07, .02, 0, .04, .12, .08, .038), .05);
    }, [-.15, -.14, -.12], [.13, .28, .12], .0095)),
    torso: () => K.once('g-torso', () => S.mesh((x, y, z) => {
      let d = S.ell(x, y, z, 0, .36, 0, .118, .2, .172);
      d = S.smin(d, S.ell(x, y, z, .004, .11, 0, .108, .19, .148), .09);
      d = S.smin(d, S.cap(x, y, Math.abs(z), [-.01, .475, .05], [-.01, .462, .155], .062, .06), .07);
      d = S.smin(d, S.cap(x, y, z, [-.012, .5, 0], [-.012, .555, 0], .066, .058), .03);
      return S.smax(d, -y - .035, .02);
    }, [-.17, -.06, -.26], [.17, .64, .26], .0165)),
    pelvis: () => K.once('g-pelvis', () => S.mesh((x, y, z) => S.smin(S.ell(x, y, z, 0, .02, 0, .112, .1, .15), S.cap(x, y, Math.abs(z), [0, 0, .08], [0, -.09, .085], .088, .08), .05), [-.16, -.2, -.2], [.16, .16, .2], .0165)),
    thigh: () => K.once('g-thigh', () => S.mesh((x, y, z) => S.smin(S.cap(x, y, z, [0, 0, 0], [0, -TH, 0], .083, .058), S.ell(x, y, z, .012, -.16, 0, .076, .17, .074), .04), [-.12, -.52, -.12], [.12, .11, .12], .015)),
    shin: () => K.once('g-shin', () => S.mesh((x, y, z) => S.smax(S.smin(S.cap(x, y, z, [0, 0, 0], [0, -SH + .01, 0], .059, .05), S.ell(x, y, z, -.02, -.12, 0, .056, .13, .053), .04), -(y + SH - .012), .01), [-.1, -.47, -.09], [.1, .08, .09], .014)),
    shoe: () => K.once('g-shoe', () => S.mesh((x, y, z) => S.smax(S.smin(S.cap(x, y, z, [-.035, -.045, 0], [.125, -.056, .004], .046, .036), S.cap(x, y, z, [-.022, -.03, 0], [-.012, .02, 0], .043, .044), .05), -(y + .07), .008), [-.1, -.1, -.07], [.19, .08, .07], .0105)),
    sole: () => K.once('g-sole', () => S.mesh((x, y, z) => S.smax(S.cap(x, 0, z, [-.035, 0, 0], [.128, 0, .004], .052, .043), Math.abs(y + .074) - .011, .008), [-.11, -.1, -.08], [.2, -.05, .08], .0095)),
    upper: () => K.once('g-upper', () => S.mesh((x, y, z) => S.cap(x, y, z, [0, 0, 0], [0, -.275, 0], .058, .043), [-.09, -.35, -.09], [.09, .09, .09], .013)),
    fore: () => K.once('g-fore', () => S.mesh((x, y, z) => S.cap(x, y, z, [0, 0, 0], [0, -.225, 0], .044, .034), [-.07, -.29, -.07], [.07, .07, .07], .012)),
    hand: () => K.once('g-hand', () => S.mesh((x, y, z) => {
      let d = S.box(x, y, z, 0, -.045, 0, .031, .044, .013, .012);
      for (let i = 0; i < 4; i++) d = S.smin(d, S.cap(x, y, z, [-.022 + i * .0148, -.08, 0], [-.018 + i * .0125, -.142 + Math.abs(i - 1.6) * .007, -.004], .0078, .0066), .006);
      d = S.smin(d, S.cap(x, y, z, [.026, -.03, 0], [.048, -.083, -.006], .011, .008), .014);
      return S.smin(d, S.cap(x, y, z, [0, .03, 0], [0, -.01, 0], .026, .025), .02);
    }, [-.055, -.17, -.05], [.07, .07, .05], .0055)),
    pack: () => K.once('g-pack', () => S.mesh((x, y, z) => S.smin(S.box(x, y, z, -.175, .29, 0, .075, .2, .135, .055), S.box(x, y, z, -.245, .2, 0, .035, .09, .1, .03), .03), [-.32, .04, -.18], [-.06, .53, .18], .014))
  };
  LAB.person = o => {
    const g = new T.Group(), body = new T.Group(); g.add(body); body.position.y = HIP;
    const add = (p, geo, mat, pos, rot) => { const m = K.mesh(geo, mat, pos, rot); p.add(m); return m; };
    const top = M.cloth(o.top), bot = M.cloth(o.bottom), skin = M.skin(o.skin), shoe = M.satin(o.shoes || 0xe8e6e0);
    add(body, G.pelvis(), bot);
    const chest = new T.Group(); body.add(chest); chest.position.y = .06; add(chest, G.torso(), top);
    const head = new T.Group(); chest.add(head); head.position.set(-.004, .585, 0); add(head, G.head(), skin); add(head, o.long ? G.long() : G.short(), M.satin(o.hair));
    const eye = K.once('g-eye', () => new T.SphereGeometry(.0105, 16, 12)), iris = K.once('g-iris', () => new T.SphereGeometry(.0088, 12, 10));
    for (const s of [-1, 1]) {
      add(head, eye, M.satin(0xf4f2ee), [.0745, .123, s * .032]); add(head, iris, M.metal(0x1c1512, .2), [.0785, .1235, s * .032]);
      add(head, K.once('g-brow', () => K.tube([[.09, .143, .018], [.0915, .149, .034], [.081, .145, .05]], .0038, 10, 6)), M.satin(o.hair), null, null).scale.z = s;
    }
    if (o.pack) { add(chest, G.pack(), M.cloth(o.pack)); for (const s of [-1, 1]) add(chest, K.once('g-strap', () => K.tube([[-.11, .5, .1], [0, .535, .105], [.112, .42, .11], [.1, .24, .13], [-.08, .14, .13]], .013, 40, 8, false, .55)), M.cloth(o.pack)).scale.z = s; }
    const legs = [], arms = [];
    for (const s of [1, -1]) {
      const th = new T.Group(), sh = new T.Group(), ft = new T.Group(); th.position.set(0, 0, s * .085); sh.position.y = -TH; ft.position.y = -SH; th.add(sh); sh.add(ft); body.add(th);
      add(th, G.thigh(), bot); add(sh, G.shin(), bot); add(ft, G.shoe(), shoe); add(ft, G.sole(), M.satin(0xf2f0ea)); legs.push({ th, sh, ft });
      const up = new T.Group(), fo = new T.Group(), ha = new T.Group(); up.position.set(-.008, .462, s * .2); fo.position.y = -.275; ha.position.y = -.235; up.add(fo); fo.add(ha); chest.add(up);
      add(up, G.upper(), top); add(fo, G.fore(), o.sleeve === false ? skin : top); add(ha, G.hand(), skin, null, [0, Math.PI / 2 * 0, 0]); arms.push({ up, fo, ha, s });
    }
    const leg = (L, dx, dy, pitch) => { // ankle target relative to the hip
      const d = Math.min(Math.hypot(dx, dy), TH + SH - .002), base = Math.atan2(dx, -dy);
      const a = Math.acos(K.clamp((TH * TH + d * d - SH * SH) / (2 * TH * d), -1, 1)), k = Math.acos(K.clamp((TH * TH + SH * SH - d * d) / (2 * TH * SH), -1, 1));
      L.th.rotation.z = base + a; L.sh.rotation.z = -(Math.PI - k); L.ft.rotation.z = -(base + a) + (Math.PI - k) + pitch;
    };
    const P = { g, head, chest, arms, phase: 0, seated: false };
    /* dist: distance walked over the supporting surface since the last call; speed sets the stride. */
    P.walk = (dist, speed) => {
      const sp = Math.abs(speed), amp = K.smooth(sp / .35), S0 = K.clamp(.78 + .28 * sp, .78, 1.16);
      P.phase = (P.phase + Math.abs(dist) / S0) % 1; const ST = .56, half = S0 * ST / 2, feet = [];
      for (let i = 0; i < 2; i++) {
        const p = (P.phase + i * .5) % 1; let x, y = AN, pit = 0, st = p < ST;
        if (st) { const u = p / ST; x = half * (1 - 2 * u); const off = K.clamp((u - .62) / .38, 0, 1); y += off * off * .055; pit = -off * off * .5 + K.clamp(1 - u / .16, 0, 1) * .2; } else { const u = (p - ST) / (1 - ST); x = -half * Math.cos(Math.PI * u); y += .055 * (1 - u) * (1 - u) + Math.sin(Math.PI * u) * .075; pit = -.5 * (1 - u) * (1 - u) + .2 * u; }
        feet.push({ x: x * amp, y: AN + (y - AN) * amp, pit: pit * amp, st });
      }
      let h = HIP; for (const f of feet) if (f.st) h = Math.min(h, f.y + Math.sqrt(Math.max(.1, (TH + SH - .004) ** 2 - f.x * f.x)));
      body.position.y = h; feet.forEach((f, i) => leg(legs[i], f.x, f.y - h, f.pit));
      const sw = Math.cos(P.phase * Math.PI * 2) * amp;
      arms.forEach((a, i) => { const q = (i ? 1 : -1) * sw; a.up.rotation.set(a.s * -.07, 0, q * .42 * Math.min(1, sp)); a.fo.rotation.z = .16 + amp * .22 + Math.max(0, q) * .25; });
      chest.rotation.y = sw * .07; chest.rotation.z = -.03 * amp;
    };
    P.sit = seatY => { body.position.y = seatY + .1; legs.forEach((L, i) => leg(L, .43 + i * .03, AN - seatY - .1, 0)); arms.forEach(a => { a.up.rotation.set(a.s * -.05, a.s * -.1, .5); a.fo.rotation.set(0, 0, .95); a.ha.rotation.set(0, 0, .1); }); chest.rotation.z = .04; };
    P.point = () => { arms[1].up.rotation.set(.1, 0, 1.45); arms[1].fo.rotation.z = .1; };
    P.wave = t => { arms[0].up.rotation.set(-.3, 0, 2.6); arms[0].fo.rotation.set(Math.sin(t * 5) * .3, 0, .4); };
    P.walk(0, 0); g.scale.setScalar(o.scale || 1); return P;
  };
  LAB.cast = {
    student: () => LAB.person({ skin: 0x8d5a3b, hair: 0x17110e, top: 0xd9483b, bottom: 0x2b3a55, shoes: 0xf1efe9, pack: 0xe0a92e }),
    observer: () => LAB.person({ skin: 0xe0ac86, hair: 0x4a2c1a, top: 0xd99a2b, bottom: 0x39424a, shoes: 0x5a3a26, long: true }),
    passenger: () => LAB.person({ skin: 0x6b4229, hair: 0x0f0c0a, top: 0x2f9db5, bottom: 0x4a4238, shoes: 0xdedbd2 }),
    walker: () => LAB.person({ skin: 0xc98f66, hair: 0x2a1a12, top: 0x7a4fa3, bottom: 0x24303c, shoes: 0xf1efe9, long: true }),
    friend: () => LAB.person({ skin: 0xf0c4a2, hair: 0x7b4a22, top: 0x4b8f5b, bottom: 0x3a3f4c, shoes: 0x2b2f36 })
  };
})();

/* ===== models/scenery ===== */
/* Trees, street furniture, buildings and roads. */
(function () {
  const K = LAB.kit, S = LAB.sdf, M = K.mat, T = THREE;
  const treeGeo = (seed, n) => K.once('tree' + seed + '/' + n, () => {
    const r = K.rng(seed), blobs = [], P = [], N = [], C = [], tr = new K.Batch();
    tr.add(K.tube([[0, -.05, 0], [.02, .7, .01], [-.03, 1.5, .02], [.04, 2.3, 0]], .1, 24, 10), M.bark()).add(K.cyl(.1, .2, .3, 14), M.bark(), [0, .1, 0]);
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + r(), R = .35 + r() * .55, y = 2.1 + r() * 1.35; blobs.push([Math.cos(a) * R, y, Math.sin(a) * R, .5 + r() * .28]); tr.add(K.tube([[0, 1.4 + r() * .5, 0], [Math.cos(a) * R * .5, y - .35, Math.sin(a) * R * .5], [Math.cos(a) * R, y, Math.sin(a) * R]], .032, 8, 6), M.bark()); }
    blobs.push([0, 3.35, 0, .62]);
    const v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), col = new T.Color();
    for (const B of blobs) for (let i = 0; i < n; i++) {
      v.set(r() - .5, r() - .5, r() - .5).normalize(); const R = B[3] * (.62 + .42 * Math.sqrt(r())), p = [B[0] + v.x * R, B[1] + v.y * R * .85, B[2] + v.z * R];
      a.set(r() - .5, r() - .5, r() - .5).normalize(); b.crossVectors(a, v).normalize(); const s = (.055 + r() * .05) * Math.sqrt(330 / n); a.multiplyScalar(s * 1.5); b.multiplyScalar(s * .75);
      const q = [[-a.x, -a.y, -a.z], [b.x, b.y, b.z], [a.x, a.y, a.z], [-b.x, -b.y, -b.z]]; col.setHSL(.25 + r() * .06, .42 + r() * .15, .17 + r() * .13 + Math.max(0, v.y) * .05).convertSRGBToLinear();
      for (const k of [0, 1, 2, 0, 2, 3]) { P.push(p[0] + q[k][0], p[1] + q[k][1], p[2] + q[k][2]); N.push(v.x, v.y * .8 + .25, v.z); C.push(col.r, col.g, col.b); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); K.metricUV(g);
    const tg = tr.build(new T.Group()).children[0].geometry; return { leaf: g, trunk: tg };
  });
  /* list: [x, y, z, scale] – one instanced draw per part */
  LAB.trees = (list, seed = 3, leaves = 260) => {
    const g = new T.Group(), t = treeGeo(seed, leaves), m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    for (const [geo, mat] of [[t.trunk, M.bark()], [t.leaf, M.leaf()]]) { const I = new T.InstancedMesh(geo, mat, list.length); list.forEach((p, i) => I.setMatrixAt(i, m.compose(new T.Vector3(p[0], p[1], p[2]), q.setFromAxisAngle(up, i * 1.9), new T.Vector3(p[3], p[3], p[3])))); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; g.add(I); }
    return g;
  };
  LAB.lamp = (b, x, y, z, dir = 1, h = 3.7) => {
    const m = M.satin(0x20282b); b.add(K.lathe([[0, 0], [.17, 0], [.17, .05], [.12, .1], [.1, .34], [.075, .4], [.055, .6], [.04, h - .4], [.036, h - .1]], 24), m, [x, y, z]);
    b.add(K.tube([[0, h - .15, 0], [0, h + .08, dir * .08], [0, h + .2, dir * .35], [0, h + .17, dir * .72]], .03, 24, 10), m, [x, y, z]).add(K.rbox(.2, .07, .46, .03), m, [x, y + h + .16, z + dir * .85]).add(K.rbox(.15, .02, .38, .008), M.glow(0xffe2ae, 2.2), [x, y + h + .12, z + dir * .85]);
  };
  LAB.bench = (b, x, y, z, ry = 0) => {
    const c = Math.cos(ry), s = Math.sin(ry), at = (px, py, pz) => [x + px * c + pz * s, y + py, z - px * s + pz * c];
    for (let i = 0; i < 4; i++) b.add(K.rbox(1.6, .035, .095, .012), M.wood(), at(0, .45, -.16 + i * .11), [0, ry, 0]);
    for (let i = 0; i < 3; i++) b.add(K.rbox(1.6, .09, .03, .012), M.wood(), at(0, .6 + i * .12, -.24 - i * .03), [0, ry, 0]);
    for (const q of [-.62, .62]) b.add(K.rbox(.05, .44, .05, .012), M.satin(0x20282b), at(q, .22, .14), [0, ry, 0]).add(K.rbox(.05, .9, .05, .012), M.satin(0x20282b), at(q, .45, -.26), [0, ry, 0]).add(K.rbox(.05, .05, .46, .012), M.satin(0x20282b), at(q, .42, -.05), [0, ry, 0]);
  };
  LAB.house = (b, x, y, z) => {
    const wall = M.concrete(0xb9a58a), tr = M.satin(0xe9e4d8), w = 4.4, d = 2.6, h = 2.5;
    b.add(K.rbox(w, h, d, .03), wall, [x, y + h / 2, z]).add(K.rbox(w + .12, .22, d + .12, .03), M.concrete(0x6c6a66), [x, y + .11, z]);
    b.add(K.extrude([[-d / 2, 0], [d / 2, 0], [0, 1.15]], w - .02, .005), wall, [x, y + h, z], [0, Math.PI / 2, 0]);
    const sl = Math.hypot(d / 2 + .25, 1.35), an = Math.atan2(1.15, d / 2);
    for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const u = (i + .5) / 9 * sl - .12; b.add(K.rbox(w + .5, .05, sl / 9 + .06, .015), M.satin(i % 2 ? 0x7d3f2f : 0x74392b), [x, y + h + 1.2 - Math.sin(an) * u, z + s * Math.cos(an) * u], [s * (an - .07), 0, 0]); }
    b.add(K.rbox(.4, .9, .4, .02), M.concrete(0x8a5a48), [x - 1.3, y + h + 1.05, z - .4]);
    const f = z + d / 2;
    b.add(K.rbox(.86, 1.95, .08, .02), tr, [x, y + 1.0, f]).add(K.rbox(.72, 1.84, .1, .02), M.paint(0x1f5a63), [x, y + .97, f + .01]).add(K.cyl(.022, .022, .1, 12), M.metal(0xd4b04a, .2), [x + .27, y + .95, f + .08], [Math.PI / 2, 0, 0]).add(K.rbox(1.2, .14, .5, .03), M.concrete(0x6c6a66), [x, y + .07, f + .25]);
    for (const q of [-1.4, 1.4]) { b.add(K.rbox(1.0, 1.1, .07, .02), tr, [x + q, y + 1.4, f]).add(K.box(.86, .96, .02), M.glow(0xffc873, .85), [x + q, y + 1.4, f + .032]).add(K.rbox(.04, .96, .04, .008), tr, [x + q, y + 1.4, f + .05]).add(K.rbox(.86, .04, .04, .008), tr, [x + q, y + 1.4, f + .05]).add(K.rbox(1.14, .07, .2, .02), tr, [x + q, y + .84, f + .06]); }
  };
  /* Display plinth with a softly lit edge, as in a museum case. */
  LAB.plinth = (b, L, D, y, z = 0, th = .5) => {
    b.add(K.rbox(L, th, D, .06), M.satin(0x0a3058), [0, y - th / 2, z]);
    b.add(K.box(L - .16, .025, .02), M.glow(0xffc20e, .8), [0, y - th * .62, z + D / 2 + .004], [0, 0, 0], [1, 1, 1], true);
  };
})();

/* ===== models/tools ===== */
/* Lofted hulls, aerofoils, trusses, clipping and scrolling for the moving-ground scenes, and the timing helper. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  K.ACC = 0xdc143c; K.VEL = 0x1f74d6;
  /* Skin through a list of rings (arrays of [x, y, z] with equal length). Faces are turned outwards automatically. */
  K.loft = (rings, cap = true, uvOf) => {
    const m = rings.length, n = rings[0].length, P = [], U = [], I = [];
    rings.forEach((r, i) => { for (let j = 0; j <= n; j++) { const p = r[j % n]; P.push(p[0], p[1], p[2]); const q = uvOf ? uvOf(i, j / n) : [i / (m - 1), j / n]; U.push(q[0], q[1]); } });
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    let vol = 0; for (let k = 0; k < I.length; k += 3) { const [a, b, c] = [I[k] * 3, I[k + 1] * 3, I[k + 2] * 3]; vol += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); }
    const flip = vol < 0; if (flip) for (let k = 0; k < I.length; k += 3) { const q = I[k]; I[k] = I[k + 1]; I[k + 1] = q; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const N = g.attributes.normal, v = new T.Vector3(), w = new T.Vector3();
    for (let i = 0; i < m; i++) { const a = i * (n + 1), b = a + n; v.fromBufferAttribute(N, a).add(w.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
    if (!cap) return g;
    const q = g.toNonIndexed(), p2 = Array.from(q.attributes.position.array), n2 = Array.from(q.attributes.normal.array), u2 = Array.from(q.attributes.uv.array);
    for (const e of [0, m - 1]) {
      const r = rings[e], c = [0, 1, 2].map(k => r.reduce((s, p) => s + p[k], 0) / n), o = rings[e ? m - 2 : 1], oc = [0, 1, 2].map(k => o.reduce((s, p) => s + p[k], 0) / n), out = new T.Vector3(c[0] - oc[0], c[1] - oc[1], c[2] - oc[2]).normalize();
      for (let j = 0; j < n; j++) { let a = r[j], b = r[(j + 1) % n]; v.set(a[0] - c[0], a[1] - c[1], a[2] - c[2]).cross(w.set(b[0] - c[0], b[1] - c[1], b[2] - c[2])); if (v.dot(out) < 0) [a, b] = [b, a]; for (const p of [c, a, b]) { p2.push(...p); n2.push(out.x, out.y, out.z); u2.push(e ? 1 : 0, .5); } }
    }
    const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute(p2, 3)); f.setAttribute('normal', new T.Float32BufferAttribute(n2, 3)); f.setAttribute('uv', new T.Float32BufferAttribute(u2, 2)); return f;
  };
  /* Smooth body along x. Station: [x, centre y, half width, height above centre, depth below centre, squareness (2 = ellipse), centre z].
     Texture u runs along x. Texture v runs round the section: 0 underside, 0.25 the +z side, 0.5 top, 0.75 the -z side. */
  K.hull = (st, o = {}) => {
    const M0 = o.along || 90, N = o.round || 48, f = st[0].length, rings = [], n = st.length, x0 = st[0][0], x1 = st[n - 1][0];
    const cr = (a, b, c, d, h0, h1, h2, t) => { // cubic with slopes limited so the skin never bulges between stations
      const s0 = (b - a) / h0, s1 = (c - b) / h1, s2 = (d - c) / h2, m1 = s0 * s1 <= 0 ? 0 : 2 * s0 * s1 / (s0 + s1), m2 = s1 * s2 <= 0 ? 0 : 2 * s1 * s2 / (s1 + s2), t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * h1 * m1 + (3 * t2 - 2 * t3) * c + (t3 - t2) * h1 * m2;
    };
    for (let i = 0; i <= M0; i++) {
      let u = i / M0; if (o.ends) u = K.lerp(u, .5 - .5 * Math.cos(Math.PI * u), o.ends);
      const x = K.lerp(x0, x1, u); let k = 0; while (k < n - 2 && Math.abs(x - x0) > Math.abs(st[k + 1][0] - x0)) k++;
      const A = st[Math.max(0, k - 1)], B = st[k], C = st[k + 1], D = st[Math.min(n - 1, k + 2)], h1 = C[0] - B[0], h0 = k ? B[0] - A[0] : h1, h2 = k < n - 2 ? D[0] - C[0] : h1, t = (x - B[0]) / h1, q = [x];
      for (let j = 1; j < f; j++) q.push(cr(k ? A[j] : 2 * B[j] - C[j], B[j], C[j], k < n - 2 ? D[j] : 2 * C[j] - B[j], h0, h1, h2, t));
      const e = 2 / (q[5] || 2), r = [];
      for (let j = 0; j < N; j++) { const a = -Math.PI / 2 + j / N * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), y = Math.sign(s) * Math.pow(Math.abs(s), e); r.push([x, q[1] + y * (s > 0 ? q[3] : q[4]), (q[6] || 0) + Math.sign(c) * Math.pow(Math.abs(c), e) * q[2]]); }
      rings.push(r);
    }
    const g = K.loft(rings, o.cap !== false, (i, v) => [(rings[i][0][0] - Math.min(x0, x1)) / Math.abs(x1 - x0), v]); return g;
  };
  /* Tapered wing with a rounded aerofoil section. The leading edge points to +x; the span runs along ±z (or up with o.up). */
  K.wing = o => {
    const N = 14, pr = []; for (let i = 0; i <= N; i++) { const x = .5 - .5 * Math.cos(Math.PI * i / N), y = 5 * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4); pr.push([x, y]); }
    const sec = [...pr.map(p => [p[0], p[1]]), ...pr.slice(1, -1).reverse().map(p => [p[0], -p[1]])], R = [], S = o.steps || 6;
    for (let i = 0; i <= S; i++) { const u = i / S, c = K.lerp(o.c0, o.c1, u), z = u * o.span, th = K.lerp(o.t0 || .12, o.t1 || o.t0 || .12, u) * c, le = -(o.sweep || 0) * u, d = (o.dih || 0) * u, cam = o.camber || 0;
      R.push(sec.map(([x, y]) => { const yy = y * th + cam * c * 4 * x * (1 - x), xx = -x * c, a = o.pitch || 0, X = le + xx * Math.cos(a) - yy * Math.sin(a), Y = xx * Math.sin(a) + yy * Math.cos(a); return o.up ? [X, z, Y] : [X, Y + d, z * (o.side || 1)]; })); }
    return K.loft(R);
  };
  K.rod = (b, mat, p, q, r = .02, s = 8) => { const a = new T.Vector3(...p), c = new T.Vector3(...q), d = c.clone().sub(a), L = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); a.add(c).multiplyScalar(.5); b.add(new T.CylinderGeometry(r, r, L, s), mat, a.toArray(), [e.x, e.y, e.z]); };
  /* Square lattice tower standing on (x, y, z) */
  K.truss = (b, mat, x, y, z, w, h, bays, r = .03) => {
    const h2 = w / 2, c = [[-h2, -h2], [h2, -h2], [h2, h2], [-h2, h2]];
    c.forEach(p => b.add(K.box(r * 2.4, h, r * 2.4), mat, [x + p[0], y + h / 2, z + p[1]]));
    for (let i = 0; i <= bays; i++) for (let k = 0; k < 4; k++) { const p = c[k], q = c[(k + 1) % 4], y0 = y + h * i / bays, y1 = y + h * (i + 1) / bays; K.rod(b, mat, [x + p[0], y0, z + p[1]], [x + q[0], y0, z + q[1]], r, 6); if (i < bays) K.rod(b, mat, i % 2 ? [x + p[0], y0, z + p[1]] : [x + q[0], y0, z + q[1]], i % 2 ? [x + q[0], y1, z + q[1]] : [x + p[0], y1, z + p[1]], r * .75, 6); }
  };
  const ZX = g => { g.rotateX(Math.PI / 2); return g; };
  K.zcyl = (r1, r2, h, s = 32) => ZX(K.cyl(r1, r2, h, s));
  K.zlathe = (p, s) => ZX(K.lathe(p, s));
  K.xlathe = (p, s) => { const g = K.lathe(p, s); g.rotateZ(-Math.PI / 2); return g; }; // profile axis along +x
  /* Paint with a drawn livery on a K.hull body */
  K.livery = (w, h, draw, o = {}) => new T.MeshPhysicalMaterial(Object.assign({ map: K.canvasTex(w, h, draw), metalness: .15, roughness: .32, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .8 }, o));
  /* Cuts everything in a group at x = ±half, the ends of the display base. */
  K.clip = (g, half) => {
    LAB.engine.renderer.localClippingEnabled = true;
    const pl = [new T.Plane(new T.Vector3(1, 0, 0), half), new T.Plane(new T.Vector3(-1, 0, 0), half)];
    g.traverse(o => { if (o.isMesh) o.material = K.once('clip' + half + o.material.uuid, () => { const m = o.material.clone(); m.clippingPlanes = pl; m.clipShadows = true; return m; }); }); return g;
  };
  /* Moving-ground scenery: the view travels with the vehicle, so the ground passes by exactly the distance travelled. */
  LAB.roller = (root, half) => {
    const it = [], tx = [];
    return {
      /* period P: the object returns every P metres. No period: it stands at one place, x0 metres ahead of the start. */
      add(g, x0, P) { K.clip(g, half); root.add(g); it.push({ g, x0, P }); return g; },
      /* make(): one stretch of scenery, len metres long and centred on x = 0. Two copies take turns, so the row never ends. */
      tile(make, len) { for (const k of [0, 1]) { const g = make(k); g.userData.r = len / 2; this.add(g, k * len, 2 * len); } },
      tex(t, P) { t.wrapS = T.RepeatWrapping; tx.push({ t, P }); return t; },
      set(s) { for (const o of it) { let x = (o.g.userData.x0 === undefined ? o.x0 : o.g.userData.x0) - s; if (o.P) x = ((x + o.P / 2) % o.P + o.P) % o.P - o.P / 2; o.g.position.x = x; o.g.visible = Math.abs(x) < half + (o.g.userData.r || 8); } for (const o of tx) o.t.offset.x = (s / o.P) % 1; }
    };
  };
  /* Flat ground strip with a drawn texture that repeats every P metres along x. */
  K.strip = (L, D, P, w, h, draw, mat = {}) => {
    const t = K.canvasTex(w, h, draw, { repeat: [1, 1] }); t.wrapT = T.ClampToEdgeWrapping; const g = new T.PlaneGeometry(L, D).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (u.getX(i) - .5) * L / P);
    const m = K.mesh(g, new T.MeshStandardMaterial(Object.assign({ map: t, roughness: .92 }, mat)), null, null, false); m.tex = t; return m;
  };
  K.noise = (g, w, h, n, seed, a = .1) => { const r = K.rng(seed); for (let i = 0; i < n; i++) { const v = r() > .5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${r() * a})`; const s = 1 + r() * 2; g.fillRect(r() * w, r() * h, s, s); } };
  LAB.timed = (s, after) => {
    const end = () => { s.done = s.t >= s.tmax - 1e-6; if (after) after(); };
    s.t = 0; s.done = false; s.restart = () => { s.t = 0; s.done = false; };
    s.seek = t => { s.t = t > s.tmax - .05 * (s.fine || 1) ? s.tmax : t; end(); }; // the last slider step always reaches the end
    s.step = dt => { s.t = Math.min(s.tmax, s.t + dt); end(); };
    return s;
  };
  const F = LAB.fmt; LAB.sg = (v, d = 1) => (+v.toFixed(d) > 0 ? '+' : '') + F(v, d);
  K.base = (b, L, z0, z1, y, k = 1) => { const D = z1 - z0, z = (z0 + z1) / 2; b.add(K.rbox(L, .5 * k, D, .05 * k), M.satin(0x0a3058), [0, y - .25 * k, z]).add(K.box(L - .16 * k, .028 * k, .02 * k), M.glow(0xffc20e, .8), [0, y - .3 * k, z1 + .004 * k], [0, 0, 0], [1, 1, 1], true); };
})();

/* ===== models/race-car ===== */
/* Open-wheel racing car, 5.5 m long, facing +x. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  const carbon = () => K.once('carbon', () => { const t = K.canvasTex(64, 64, (g, w) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const a = (i + j) % 4 < 2; g.fillStyle = a ? '#1b1e22' : '#0e1013'; g.fillRect(i * 8, j * 8, 8, 8); } }, { repeat: [14, 14] }); return new T.MeshPhysicalMaterial({ map: t, roughness: .42, metalness: .3, clearcoat: 1, clearcoatRoughness: .1 }); });
  const GOLD = '#ffb300', NAVY = '#0a2a5e';
  const body = () => K.once('rc-body', () => K.livery(2048, 512, (g, w, h) => {
    g.fillStyle = GOLD; g.fillRect(0, 0, w, h); const X = x => (x + 2.3) / 5.05 * w;
    g.fillStyle = NAVY; for (const f of [0, 1]) { g.save(); if (f) { g.translate(0, h); g.scale(1, -1); } g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * .66); g.bezierCurveTo(X(0), h * .66, X(1), h * .8, X(2.75), h * .78); g.lineTo(w, h); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, h * .655); g.bezierCurveTo(X(0), h * .655, X(1), h * .795, X(2.75), h * .775); g.lineTo(w, h * .76); g.bezierCurveTo(X(1), h * .77, X(0), h * .635, 0, h * .635); g.fill(); g.restore(); g.fillStyle = NAVY; }
    g.fillStyle = NAVY; g.fillRect(X(2.42), 0, w, h); g.fillStyle = '#fff'; g.fillRect(X(2.36), 0, 12, h);
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(X(1.72), h * .5, 66, 58, 0, 0, 7); g.fill(); g.fillStyle = NAVY; g.font = '800 84px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('9', X(1.72), h * .5 + 4);
  }));
  const pod = side => K.once('rc-pod' + side, () => K.livery(1024, 512, (g, w, h) => {
    g.fillStyle = GOLD; g.fillRect(0, 0, w, h); g.fillStyle = NAVY; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * .72); g.bezierCurveTo(w * .4, h * .74, w * .7, h * .92, w, h * .9); g.lineTo(w, h); g.fill(); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, h * .28); g.bezierCurveTo(w * .4, h * .26, w * .7, h * .08, w, h * .1); g.lineTo(w, 0); g.fill();
    g.fillStyle = '#ffffff'; g.font = 'italic 800 104px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w * .6, side > 0 ? h * .745 : h * .255); if (side < 0) g.rotate(Math.PI); g.fillText('LAB 9', 0, 0); g.restore();
  }));
  function wheel(wd) {
    return K.once('rc-wheel' + wd, () => {
      const b = new K.Batch(), h = wd / 2, R = .345, al = M.metal(0x2b2f35, .32), hb = M.metal(0xc9a24a, .3);
      b.add(K.zlathe([[.232, -h + .02], [.25, -h], [.315, -h + .004], [.336, -h + .028], [R, -h + .07], [R, h - .07], [.336, h - .028], [.315, h - .004], [.25, h], [.232, h - .02]], 64), M.rubber());
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const g = new T.RingGeometry(.268, .296, 18, 1, i * Math.PI / 2 + .25, .95); if (s < 0) g.rotateY(Math.PI); b.add(g, M.satin(0xffc20e), [0, 0, s * (h + .0015)], [0, 0, 0], [1, 1, 1], true); } // paint marks make the rotation visible
      b.add(K.zlathe([[.225, -h + .015], [.238, -h + .012], [.236, 0], [.238, h - .012], [.225, h - .015], [.212, 0], [.225, -h + .015]], 56), al);
      const sp = K.extrude([[-.013, .045], [.013, .045], [.02, .225], [-.02, .225]], .03, .005); for (let i = 0; i < 14; i++) for (const s of [1, -1]) b.add(sp, al, [0, 0, s * (h - .05)], [s * .12, 0, i * Math.PI / 7]);
      b.add(K.zcyl(.18, .18, .03, 40), M.metal(0x6d6259, .45), [0, 0, 0]); for (const s of [1, -1]) b.add(K.zcyl(.05, .06, .05, 24), hb, [0, 0, s * (h - .035)]).add(K.zcyl(.024, .024, .03, 6), M.metal(0xdc143c, .4), [0, 0, s * (h - .005)]); return b;
    });
  }
  LAB.raceCar = () => {
    const g = new T.Group(), up = new T.Group(), b = new K.Batch(), cf = carbon(), gd = M.paint(0xffb300), nv = M.paint(0x0a2a5e), dk = M.dark(), wheels = []; g.add(up);
    up.add(K.mesh(K.once('rc-mono', () => K.hull([[-2.3, .36, .07, .07, .08, 2.4], [-1.9, .36, .13, .13, .14, 2.6], [-1.2, .38, .27, .2, .24, 3], [-.6, .4, .35, .23, .29, 3.4], [-.1, .4, .36, .19, .3, 3.6], [.45, .4, .33, .2, .29, 3.6], [.75, .4, .29, .23, .25, 3.3], [1.3, .39, .22, .19, .17, 3], [1.9, .345, .165, .12, .1, 2.8], [2.4, .275, .125, .07, .06, 2.6], [2.68, .235, .09, .04, .04, 2.3], [2.75, .23, .05, .02, .02, 2]], { along: 150, round: 64 })), body()));
    up.add(K.mesh(K.once('rc-cover', () => K.hull([[-2.25, .47, .025, .05, .1, 2], [-1.8, .53, .06, .1, .16, 2.2], [-1.2, .62, .12, .17, .25, 2.3], [-.75, .72, .15, .2, .3, 2.3], [-.45, .8, .125, .15, .3, 2.3], [-.36, .82, .115, .115, .25, 2.4]], { along: 70 })), gd));
    b.add(K.hull([[-.4, .83, .088, .085, .08, 2.4], [-.345, .83, .09, .088, .085, 2.4]], { along: 2 }), dk).add(K.extrude([[-2.2, .5], [-.85, .88], [-.95, .93], [-2.05, .8]], .014, .004), nv);
    for (const s of [1, -1]) {
      up.add(K.mesh(K.once('rc-pod' + 'g' + s, () => K.hull([[-1.95, .28, .05, .09, .12, 2.4, s * .2], [-1.5, .31, .11, .14, .18, 2.8, s * .27], [-.9, .36, .22, .2, .24, 3.4, s * .42], [-.2, .4, .26, .22, .27, 4, s * .5], [.3, .41, .24, .2, .26, 5, s * .52], [.46, .42, .21, .165, .22, 5, s * .53]], { along: 80 })), pod(s)));
      b.add(K.rbox(.03, .29, .36, .014, 3), dk, [.462, .395, s * .53]); for (let i = 0; i < 4; i++) b.add(K.rbox(.012, .012, .34, .004), cf, [.482, .3 + i * .06, s * .53]);
      for (let i = 0; i < 5; i++) b.add(K.rbox(.075, .012, .2, .005), dk, [-.42 - i * .13, .602 - i * .012, s * .46], [s * .12, 0, -.35]); // cooling louvres
      b.add(K.tube([[.3, .62, s * .3], [.34, .69, s * .42], [.34, .72, s * .5]], .011, 12, 8), cf).add(K.rbox(.05, .07, .17, .02, 3), gd, [.34, .735, s * .57]).add(K.box(.004, .05, .14), M.metal(0xdfe8ee, .05), [.313, .735, s * .57]);
    }
    // floor and diffuser
    const fl = K.extrude([[.95, -.3], [.7, -.72], [-1.25, -.74], [-1.45, -.5], [-2.3, -.48], [-2.3, .48], [-1.45, .5], [-1.25, .74], [.7, .72], [.95, .3]], .03, .008); fl.rotateX(Math.PI / 2); b.add(fl, cf, [0, .085, 0]); b.add(K.rbox(.55, .02, .92, .006), cf, [-2.28, .16, 0], [0, 0, -.28]); for (let i = -3; i <= 3; i++) b.add(K.box(.5, .13, .012), cf, [-2.28, .13, i * .14]);
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) b.add(K.rbox(.3, .17 + i * .04, .012, .005), cf, [.62 - i * .13, .2 + i * .02, s * (.44 + i * .1)], [0, s * -.18, 0]);
    // front wing: main plane and flaps, endplates
    for (const s of [1, -1]) { const W = (c0, c1, span, x, y, p, sw, mt) => b.add(K.wing({ c0, c1, span, sweep: sw, side: s, t0: .11, camber: -.05, pitch: p }), mt, [x, y, 0]); W(.32, .28, .96, 2.86, .115, .06, .2, nv); W(.17, .16, .8, 2.62, .165, .28, .13, gd); W(.14, .13, .8, 2.5, .215, .45, .1, gd); b.add(K.rbox(.46, .2, .014, .006), nv, [2.48, .18, s * .965], [0, s * .1, 0]).add(K.rbox(.4, .012, .07, .005), cf, [2.48, .09, s * .94]).add(K.rbox(.12, .1, .014, .005), cf, [2.62, .17, s * .075]); }
    // rear wing
    for (const [c, x, y, p, m] of [[.34, -2.18, .845, .12, nv], [.2, -2.44, .93, .62, gd]]) { const w = K.wing({ c0: c, c1: c, span: 1.0, side: 1, t0: .12, camber: -.06, pitch: p }); b.add(w, m, [x, y, -.5]); } b.add(K.wing({ c0: .2, c1: .2, span: .9, t0: .1, pitch: .12 }), cf, [-2.22, .5, -.45]);
    for (const s of [1, -1]) b.add(K.extrude([[-2.68, .4], [-2.16, .4], [-2.1, .62], [-2.1, .98], [-2.66, 1.02]], .016, .005), nv, [0, 0, s * .505]).add(K.box(.36, .028, .004), M.satin(0xffffff), [-2.38, .94, s * .515]); b.add(K.rbox(.1, .5, .02, .008), cf, [-2.2, .62, .05], [0, 0, .12]).add(K.rbox(.1, .5, .02, .008), cf, [-2.2, .62, -.05], [0, 0, .12]).add(K.rbox(.04, .09, .07, .012), M.glow(0xff1a10, 1.6), [-2.52, .3, 0]);
    b.add(K.xlathe([[0, 0], [.03, 0], [.045, -.16], [.038, -.16], [.026, -.03]], 24), M.metal(0x8b7a6a, .35), [-2.36, .42, 0]);
    // cockpit, driver and halo
    b.add(K.hull([[-.42, .6, .19, .1, .12, 3], [-.2, .57, .24, .07, .12, 3], [.35, .565, .2, .045, .1, 3], [.48, .56, .1, .03, .06, 3]], { along: 24 }), dk).add(K.rbox(.2, .2, .4, .06, 3), M.cloth(0x1a1d21), [-.36, .7, 0]);
    const hel = K.livery(512, 256, (c, w, h) => { c.fillStyle = '#f7f9fc'; c.fillRect(0, 0, w, h); c.fillStyle = '#dc143c'; c.fillRect(0, h * .1, w, h * .17); c.fillStyle = '#0a2a5e'; c.fillRect(0, h * .72, w, h * .28); }); b.add(new T.SphereGeometry(.135, 40, 28), hel, [-.13, .77, 0], [0, 0, 0], [1.12, 1.02, .92]).add(new T.SphereGeometry(.137, 32, 12, Math.PI * .72, Math.PI * .56, Math.PI * .36, Math.PI * .2), K.once('visor', () => new T.MeshPhysicalMaterial({ color: 0x101820, roughness: .06, metalness: .7, clearcoat: 1 })), [-.127, .77, 0], [0, 0, 0], [1.13, 1.03, .93]);
    b.add(K.hull([[-.3, .56, .1, .09, .1, 2.4], [-.12, .56, .22, .08, .1, 2.6], [.04, .55, .16, .05, .1, 2.6]], { along: 16 }), M.cloth(0x0a2a5e)); for (const s of [1, -1]) b.add(K.tube([[-.08, .59, s * .17], [.12, .58, s * .19], [.3, .62, s * .1]], .038, 16, 10), M.cloth(0x0a2a5e)); b.add(K.rbox(.03, .11, .22, .012), dk, [.33, .63, 0], [0, 0, -.3]);
    const ti = M.metal(0x23272c, .35); b.add(K.tube([[-.42, .66, .27], [-.3, .84, .28], [0, .9, .255], [.3, .91, .15], [.41, .905, 0], [.3, .91, -.15], [0, .9, -.255], [-.3, .84, -.28], [-.42, .66, -.27]], .027, 90, 14, false, .5), ti).add(K.tube([[.41, .905, 0], [.5, .8, 0], [.6, .6, 0]], .021, 16, 12), ti);
    b.add(K.rbox(.06, .035, .1, .014, 3), M.paint(0x1f74d6), [-.42, .99, 0]).add(K.rbox(.02, .05, .02, .004), cf, [-.42, .96, 0]);
    // suspension
    for (const [x, zi, zo, y] of [[1.72, .17, .74, .345], [-1.72, .14, .68, .345]]) for (const s of [1, -1]) { for (const [dx, yi, yo] of [[.24, .44, .47], [-.2, .44, .47], [.24, .26, .22], [-.2, .26, .22]]) K.rod(b, cf, [x + dx, yi, s * zi], [x, yo, s * zo], .0125, 10); K.rod(b, cf, [x + .02, .5, s * zi], [x, .24, s * zo], .011, 10); b.add(K.rbox(.17, .34, .05, .02), dk, [x, y, s * (zo - .02)]); }
    b.build(up);
    for (const [x, w, z] of [[1.72, .3, .84], [-1.72, .39, .8]]) for (const s of [1, -1]) { const q = new T.Group(); wheel(w).build(q); q.position.set(x, .345, s * z); g.add(q); wheels.push(q); }
    return { g, pose: (d, a) => { wheels.forEach(q => { q.rotation.z = -d / .345; }); up.rotation.z = a * .0009; } };
  };
  /* Trackside scenery for the moving ground */
  LAB.grandstand = L => {
    const g = new T.Group(), b = new K.Batch(), st = M.satin(0x3a4658), r = K.rng(4), pts = [];
    for (let i = 0; i < 5; i++) { b.add(K.rbox(L, .42, .8, .02), M.concrete(0x9aa1a8), [0, .3 + i * .4, -i * .75]); for (let x = -L / 2 + .3; x < L / 2 - .2; x += .5) if (r() < .86) pts.push([x + (r() - .5) * .12, .51 + i * .4, -i * .75 + .05, r()]); }
    for (let x = -L / 2 + .2; x <= L / 2; x += (L - .4) / 4) { b.add(K.box(.12, 4.1, .12), st, [x, 2.05, -3.9]); K.rod(b, st, [x, 4.1, -3.9], [x, 4.5, .1], .05); K.rod(b, st, [x, 2.9, -3.9], [x, 4.3, -1.7], .035); } b.add(K.rbox(L + .4, .08, 4.6, .03), M.paint(0x1f5fa8), [0, 4.33, -1.8], [-.1, 0, 0]).add(K.box(L + .4, .24, .06), M.satin(0xffc20e), [0, 4.52, .5]).add(K.box(L, 1.0, .06), M.satin(0xe9edf2), [0, .5, .5]); b.build(g);
    const bg = K.once('crowd-b', () => K.hull([[0, 0, .13, .1, .1, 2.4], [.2, 0, .17, .11, .1, 2.6], [.4, 0, .15, .09, .08, 2.4], [.5, 0, .05, .04, .04, 2]], { along: 8, round: 12 }).rotateZ(Math.PI / 2)), hg = K.once('crowd-h', () => new T.SphereGeometry(.105, 12, 10)), m = new T.Matrix4(), col = new T.Color();
    const cb = new T.InstancedMesh(bg, new T.MeshStandardMaterial({ roughness: .9 }), pts.length), ch = new T.InstancedMesh(hg, new T.MeshStandardMaterial({ roughness: .7 }), pts.length), C = [0xd9483b, 0x1f74d6, 0xffc20e, 0xf4f6f9, 0x2e9e5b, 0x7a4fa3, 0xe08a00, 0x2f9db5], H = [0x8d5a3b, 0xe0ac86, 0x6b4229, 0xc98f66, 0xf0c4a2, 0x2a1a12];
    pts.forEach((p, i) => { cb.setMatrixAt(i, m.makeTranslation(p[0], p[1], p[2])); cb.setColorAt(i, col.setHex(C[p[3] * 97 % 8 | 0])); ch.setMatrixAt(i, m.makeTranslation(p[0], p[1] + .6, p[2])); ch.setColorAt(i, col.setHex(H[p[3] * 53 % 6 | 0])); }); cb.frustumCulled = ch.frustumCulled = false; g.add(cb, ch); g.userData.r = L / 2 + 2; return g;
  };
})();

/* ===== models/train ===== */
/* High-speed electric train facing +x, station and railway. Real proportions in metres. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, X0 = -30, X1 = 10;
  LAB.train = () => {
    const g = new T.Group(), b = new K.Batch(), wh = [], W = X1 - X0;
    const st = [[X0, 2.3, 1.66, 1.5, 1.45, 4.2], [-6, 2.3, 1.66, 1.5, 1.45, 4.2], [0, 2.3, 1.66, 1.5, 1.45, 4], [2.6, 2.24, 1.64, 1.42, 1.4, 3.5], [4.6, 2.05, 1.56, 1.2, 1.22, 3.1], [6.4, 1.75, 1.42, .92, .95, 2.8], [8, 1.42, 1.18, .64, .68, 2.6], [9.2, 1.17, .85, .4, .46, 2.4], [9.8, 1.03, .5, .2, .28, 2.2], [10, 1, .16, .07, .12, 2]];
    const lv = (glow) => (c, w, h) => {
      const X = x => (x - X0) / W * w; c.fillStyle = glow ? '#000' : '#f4f7fa'; c.fillRect(0, 0, w, h);
      for (const f of [0, 1]) { // f = 0: +z side (lower half of the canvas), f = 1: -z side
        c.save(); if (f) { c.translate(0, h); c.scale(1, -1); } const Y = v => h * (1 - v); // v: position round the section
        if (!glow) {
          c.fillStyle = '#2b3440'; c.fillRect(0, Y(.115), w, h); c.fillStyle = '#0b4fb3'; c.beginPath(); c.moveTo(0, Y(.175)); c.lineTo(X(3), Y(.175)); c.bezierCurveTo(X(6), Y(.18), X(8), Y(.22), X(10), Y(.3)); c.lineTo(X(10), Y(.17)); c.bezierCurveTo(X(8), Y(.15), X(6), Y(.13), X(3), Y(.125)); c.lineTo(0, Y(.125)); c.fill();
          c.fillStyle = '#ffc20e'; c.beginPath(); c.moveTo(0, Y(.188)); c.lineTo(X(3), Y(.188)); c.bezierCurveTo(X(6), Y(.195), X(8), Y(.24), X(10), Y(.32)); c.lineTo(X(10), Y(.3)); c.bezierCurveTo(X(8), Y(.22), X(6), Y(.18), X(3), Y(.175)); c.lineTo(0, Y(.175)); c.fill();
          c.fillStyle = '#c9d2dc'; c.fillRect(0, Y(.5), w, h * .07);
        }
        for (let x = X0 + 1.2; x < 0; x += 1.75) { const k = ((x - X0) % 25); if (Math.abs(x + 4.4) < 1.3 || Math.abs(x + 24) < 1.2 || Math.abs(x + 16) < 1.4) continue; c.fillStyle = glow ? '#6a5a3c' : '#152231'; const y = Y(.312), hh = h * .082, ww = 1.25 / W * w; c.beginPath(); const r = 14; c.moveTo(X(x) + r, y); c.arcTo(X(x) + ww, y, X(x) + ww, y + hh, r); c.arcTo(X(x) + ww, y + hh, X(x), y + hh, r); c.arcTo(X(x), y + hh, X(x), y, r); c.arcTo(X(x), y, X(x) + ww, y, r); c.fill(); if (!glow) { c.fillStyle = 'rgba(160,200,230,.22)'; c.beginPath(); c.moveTo(X(x) + ww * .5, y); c.lineTo(X(x) + ww * .8, y); c.lineTo(X(x) + ww * .5, y + hh); c.lineTo(X(x) + ww * .2, y + hh); c.fill(); } }
        for (const x of [-4.9, -24.6]) { if (glow) { c.fillStyle = '#6a5a3c'; c.fillRect(X(x + .3), Y(.315), .5 / W * w, h * .075); continue; } c.fillStyle = '#0b4fb3'; c.fillRect(X(x), Y(.335), 1.1 / W * w, h * .215); c.fillStyle = '#152231'; c.fillRect(X(x + .3), Y(.315), .5 / W * w, h * .075); c.strokeStyle = '#5b6774'; c.lineWidth = 3; c.strokeRect(X(x), Y(.335), 1.1 / W * w, h * .215); }
        if (!glow) { c.strokeStyle = 'rgba(60,75,92,.55)'; c.lineWidth = 2; for (const x of [2.2, 5.2]) { c.beginPath(); c.moveTo(X(x), Y(.12)); c.lineTo(X(x), Y(.5)); c.stroke(); } c.fillStyle = '#152231'; c.beginPath(); c.moveTo(X(1.7), Y(.36)); c.lineTo(X(2.9), Y(.365)); c.lineTo(X(3.15), Y(.3)); c.lineTo(X(1.7), Y(.29)); c.fill(); }
        // windscreen wraps over the top of the nose
        c.fillStyle = glow ? '#000' : '#0d1722'; c.beginPath(); c.moveTo(X(4.0), Y(.505)); c.lineTo(X(4.0), Y(.43)); c.bezierCurveTo(X(4.6), Y(.375), X(5.6), Y(.375), X(6.5), Y(.42)); c.lineTo(X(6.9), Y(.505)); c.fill();
        c.restore();
      }
      if (!glow) { c.fillStyle = '#2b3440'; c.fillRect(X(-15.25), 0, .5 / W * w, h); }
    };
    const mt = K.once('trainmat', () => K.livery(4096, 1024, lv(false), { emissive: 0xffffff, emissiveMap: K.canvasTex(1024, 256, lv(true)), emissiveIntensity: .7, metalness: .25, roughness: .28 }));
    g.add(K.mesh(K.once('traingeo', () => K.hull(st, { along: 170, round: 72 })), mt));
    for (const s of [1, -1]) { b.add(K.hull([[7.5, 1.32, .06, .05, .05, 2.4, s * 1.02], [8.3, 1.24, .13, .08, .06, 2.6, s * .92], [9.05, 1.12, .07, .04, .04, 2.2, s * .72]], { along: 24, round: 20 }), M.glow(0xfff1d0, 2.2)).add(K.rbox(5, .5, .06, .02), M.dark(), [-12.5, .72, s * 1.42]).add(K.rbox(4, .5, .06, .02), M.dark(), [1.6, .74, s * 1.4]); }
    b.add(K.hull([[7.6, .62, 1.1, .26, .3, 3], [9.2, .6, .9, .22, .28, 3], [9.75, .6, .4, .14, .2, 2.4]], { along: 20 }), M.satin(0x2b3440)); // obstacle deflector
    // roof equipment and pantograph
    b.add(K.rbox(5, .18, 1.5, .06), M.satin(0xb9c3cd), [-9, 3.84, 0]).add(K.rbox(2, .14, 1.2, .05), M.satin(0xb9c3cd), [-21, 3.84, 0]); const pm = M.metal(0x4a525a, .4), px = -10.4; for (const s of [1, -1]) { K.rod(b, pm, [px - .6, 3.95, s * .42], [px + .55, 4.6, s * .22], .035); K.rod(b, pm, [px + .55, 4.6, s * .22], [px - .35, 5.28, s * .3], .025); b.add(K.cyl(.07, .1, .2, 16), M.satin(0x7d3f2f), [px - .6, 3.98, s * .42]); } b.add(K.rbox(.1, .05, 1.7, .02), pm, [px - .35, 5.31, 0]).add(K.rbox(.05, .05, .5, .02), pm, [px + .55, 4.6, 0]);
    // bogies
    for (const x of [-26.5, -18.5, -12, -2.6]) for (const s of [1, -1]) { b.add(K.rbox(3.1, .26, .16, .05), M.dark(), [x, .62, s * .98]); for (const d of [-1.05, 1.05]) b.add(K.rbox(.34, .34, .2, .05), M.satin(0x39424c), [x + d, .5, s * 1.02]).add(K.cyl(.1, .1, .3, 16), M.metal(0xb4bbc0, .35), [x + d * .55, .82, s * .98]); }
    b.build(g);
    const wg = K.once('trwheel', () => { const q = new K.Batch(), a = M.metal(0x9aa2a8, .3); for (const s of [1, -1]) { q.add(K.zlathe([[.06, -.06], [.12, -.05], [.36, -.035], [.4, -.065], [.46, -.065], [.46, .04], [.43, .065], [.36, .05], [.12, .06], [.06, .08]], 44), a, [0, 0, s * .76]); for (let i = 0; i < 5; i++) q.add(K.zcyl(.03, .03, .03, 12), M.dark(), [Math.cos(i * 1.257) * .24, Math.sin(i * 1.257) * .24, s * .81]); } q.add(K.zcyl(.07, .07, 1.6, 16), a); return q; });
    for (const x of [-26.5, -18.5, -12, -2.6]) for (const d of [-1.05, 1.05]) { const o = wg.build(new T.Group()); o.position.set(x + d, .46, 0); g.add(o); wh.push(o); }
    return { g, roll: d => wh.forEach(o => { o.rotation.z = -d / .46; }) };
  };
  /* One 40 m railway section: rails run the whole base; sleepers and masts repeat. */
  LAB.railway = (b, L, z = 0) => { const st = M.metal(0x9aa2a8, .28); for (const s of [1, -1]) b.add(K.extrude([[-.07, -.16], [.07, -.16], [.07, -.13], [.012, -.11], [.012, -.045], [.036, -.03], [.036, 0], [-.036, 0], [-.036, -.03], [-.012, -.045], [-.012, -.11], [-.07, -.13]], L, .002).rotateY(Math.PI / 2), st, [0, 0, z + s * .76]); };
  LAB.mast = () => { const g = new T.Group(), b = new K.Batch(), m = M.metal(0x8d969d, .45); K.truss(b, m, 0, -.2, -2.6, .3, 6.6, 9, .022); K.rod(b, m, [0, 6.1, -2.5], [0, 5.9, .3], .035); K.rod(b, m, [0, 5.0, -2.5], [0, 5.86, .1], .03); b.add(K.cyl(.05, .05, .3, 12), M.satin(0x7d3f2f), [0, 5.75, 0]); K.rod(b, m, [0, 5.6, 0], [0, 5.34, 0], .015); b.build(g); g.userData.r = 1; return g; };
  /* Station: stop position is x = 0 of the group (the train's nose stops 1.2 m before the sign). */
  LAB.station = () => {
    const g = new T.Group(), b = new K.Batch(), L = 44, x0 = -19, fr = M.satin(0x20344c), wh = M.satin(0xe9edf2), gl = M.glass(0xaed8e8, .3), P = 1.02;
    // far platform and hall
    b.add(K.rbox(L, P + .35, 4.6, .04), M.concrete(0xb3b8bb), [x0, (P - .35) / 2, -4.25]).add(K.box(L, .012, .4), M.satin(0xffc20e), [x0, P + .004, -2.35]).add(K.box(L, .012, .08), M.satin(0xffffff), [x0, P + .004, -2.02]);
    for (let i = 0; i < 9; i++) { const x = x0 - L / 2 + 2 + i * 5; b.add(K.cyl(.11, .13, 4.3, 20), wh, [x, P + 2.15, -4.6]); for (const d of [-1, 1]) K.rod(b, wh, [x, P + 3.1, -4.6], [x + d * 1.7, P + 4.55, -4.6], .05); b.add(K.tube([[x, P + 4.35, -6.6], [x, P + 5.0, -5.4], [x, P + 5.1, -4], [x, P + 4.7, -2.5]], .07, 24, 10), wh); }
    const arc = []; for (let i = 0; i <= 10; i++) { const u = i / 10, z = -6.6 + u * 4.2; arc.push([z, P + 4.45 + Math.sin(Math.PI * (.16 + u * .72)) * .72]); } for (let i = 0; i < 10; i++) { const [z, y] = arc[i], [z2, y2] = arc[i + 1]; b.add(K.box(L, .03, Math.hypot(z2 - z, y2 - y) * .97), i > 2 && i < 8 ? gl : wh, [x0, (y + y2) / 2, (z + z2) / 2], [-Math.atan2(y2 - y, z2 - z), 0, 0]); }
    b.add(K.rbox(L, .16, .12, .04), M.satin(0x0b4fb3), [x0, P + 4.72, -2.42]).add(K.box(L, 3.6, .1), gl, [x0, P + 1.9, -6.5]); for (let x = x0 - L / 2; x <= x0 + L / 2; x += 2.75) b.add(K.box(.07, 3.7, .13), fr, [x, P + 1.85, -6.5]); b.add(K.box(L, .08, .13), fr, [x0, P + 2.5, -6.5]);
    for (const x of [-14.5, 1.2]) { b.add(K.rbox(3.4, .62, .12, .04), M.satin(0x0a3058), [x, P + 3.5, -3.9]).add(K.box(.04, .7, .04), fr, [x - 1.3, P + 4.1, -3.9]).add(K.box(.04, .7, .04), fr, [x + 1.3, P + 4.1, -3.9]); }
    LAB.bench(b, -6, P, -5.6); LAB.bench(b, -16, P, -5.6); b.add(K.cyl(.22, .19, .85, 24), M.metal(0xb4bbc0, .35), [-3.4, P + .42, -5.7]);
    // near platform, low enough to keep the train in view
    b.add(K.rbox(L, P + .35, 2.6, .04), M.concrete(0xb3b8bb), [x0, (P - .35) / 2, 3.25]).add(K.box(L, .012, .4), M.satin(0xffc20e), [x0, P + .004, 2.35]).add(K.box(L, .012, .08), M.satin(0xffffff), [x0, P + .004, 2.02]);
    b.add(K.cyl(.045, .05, 2.6, 16), fr, [1.2, P + 1.3, 2.9]).add(K.rbox(.08, .7, .7, .03), M.satin(0xffc20e), [1.2, P + 2.5, 2.9], [0, -.9, 0]); b.build(g);
    const sg = K.canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#0a3058'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '700 54px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Central Station', w / 2, h / 2 + 3); }); for (const x of [-14.5, 1.2]) g.add(K.mesh(new T.PlaneGeometry(3.2, .55), new T.MeshStandardMaterial({ map: sg, color: 0xc8c8c8, emissive: 0xffffff, emissiveMap: sg, emissiveIntensity: .25 }), [x, P + 3.5, -3.835], null, false));
    const c = LAB.cast; [[c.student, -3.1, 3.3, 1.7], [c.observer, -4.2, 3.6, 1.4], [c.walker, -8.6, 3.2, 1.6], [c.passenger, .1, -4.6, -1.2], [c.friend, 2.3, -4.2, -1.6]].forEach(([f, x, z, r]) => { const p = f(); p.g.position.set(x, P, z); p.g.rotation.y = r; g.add(p.g); });
    g.userData.r = 60; return g;
  };
})();

/* ===== models/rocket ===== */
/* Launch vehicle, service tower, exhaust flame and smoke. The rocket is 5 units tall with its base at y = 0. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  LAB.rocket = tone => {
    const g = new T.Group(), b = new K.Batch(), R = .36, css = '#' + tone.toString(16).padStart(6, '0');
    const skin = K.livery(1024, 2048, (c, w, h) => {
      c.fillStyle = '#f3f6f9'; c.fillRect(0, 0, w, h); const Y = y => h * (1 - y / 5);
      c.strokeStyle = 'rgba(70,85,105,.35)'; c.lineWidth = 2; for (let y = .7; y < 3.7; y += .27) { c.beginPath(); c.moveTo(0, Y(y)); c.lineTo(w, Y(y)); c.stroke(); }
      c.fillStyle = 'rgba(70,85,105,.35)'; for (let y = .72; y < 3.7; y += .27) for (let x = 0; x < w; x += 16) c.fillRect(x, Y(y), 3, 3);
      c.fillStyle = '#12171d'; c.fillRect(0, Y(2.72), w, h * .05); for (let i = 0; i < 4; i++) c.fillRect((i * 2) * w / 8, Y(.95), w / 8, h * .1);
      c.fillStyle = css; c.fillRect(0, Y(3.72), w, h * .035); c.fillRect(0, Y(2.42), w, h * .012); for (const u of [.0, .25, .5, .75]) { c.save(); c.translate(w * (u + .0) + 64, Y(1.85)); c.rotate(-Math.PI / 2); c.font = '800 118px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tone === 0x1f74d6 ? 'A' : 'B', 0, 0); c.restore(); }
      K.noise(c, w, h, 5000, 3, .05);
    }, { roughness: .36 });
    const pr = [[.3, .28], [.34, .3], [R, .42], [R, 2.45], [R * .985, 2.46], [R * .985, 2.7], [R, 2.71], [R, 3.35], [.375, 3.42], [.42, 3.55], [.425, 3.62], [.425, 4.05]]; for (let i = 1; i <= 16; i++) { const u = i / 16; pr.push([.425 * Math.sqrt(1 - Math.pow(u, 1.75)) + .0001, 4.05 + u * .95]); }
    const hg = K.lathe(pr, 72), uv = hg.attributes.uv, p = hg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, p.getY(i) / 5); b.add(hg, skin);
    b.add(K.cyl(.335, .335, .06, 40), M.dark(), [0, .29, 0]);
    // engine bells
    const bell = K.lathe([[.045, .2], [.05, .14], [.075, .07], [.105, 0], [.098, 0], [.068, .07], [.042, .14]], 32), bm = M.metal(0x8a6f58, .32); b.add(bell, bm, [0, .06, 0], [0, 0, 0], [1.25, 1.25, 1.25]); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.add(bell, bm, [Math.cos(a) * .21, .09, Math.sin(a) * .21]); b.add(new T.TorusGeometry(.068, .008, 6, 20), M.metal(0xb4bbc0, .3), [Math.cos(a) * .21, .17, Math.sin(a) * .21], [Math.PI / 2, 0, 0]); }
    for (let i = 0; i < 4; i++) { // fins and grid fins
      const a = Math.PI / 4 + i * Math.PI / 2, f = K.extrude([[.33, .3], [.78, .1], [.8, .36], [.33, 1.05]], .035, .012); b.add(f, M.paint(tone), [0, 0, 0], [0, a, 0]);
      const c = Math.cos(a), s = Math.sin(a), m = M.metal(0x6d757c, .4); for (let k = 0; k < 4; k++) { b.add(K.box(.2, .02, .012), m, [c * .46, 2.5 + k * .055, -s * .46], [0, a, 0]).add(K.box(.012, .185, .02), m, [c * (.38 + k * .053), 2.583, -s * (.38 + k * .053)], [0, a, 0]); }
    }
    for (const a of [.1, Math.PI + .1]) b.add(K.rbox(.05, 2.0, .035, .012), M.satin(0xd5dce3), [Math.cos(a) * .365, 1.42, -Math.sin(a) * .365], [0, a, 0]);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.add(K.rbox(.06, .13, .1, .02), M.satin(0x20344c), [Math.cos(a) * .4, 3.5, -Math.sin(a) * .4], [0, a, 0]); }
    b.add(K.cyl(.006, .012, .22, 10), M.metal(), [0, 5.08, 0]); return b.build(g);
  };
  LAB.launchPad = side => {
    const g = new T.Group(), b = new K.Batch(), st = M.satin(0xb5412c), gy = M.satin(0x55616d), x = side * 1.75;
    b.add(K.rbox(5.4, .3, 3.6, .04), M.concrete(0xa7acae), [side * .5, .12, 0]).add(K.rbox(1.7, .42, 1.7, .03), gy, [0, .42, 0]).add(K.cyl(.5, .5, .02, 40), M.dark(), [0, .635, 0]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.add(K.rbox(.16, .2, .1, .02), M.metal(0x7d8489, .4), [Math.cos(a) * .5, .7, Math.sin(a) * .5], [0, -a, 0]); }
    for (let i = 0; i < 9; i++) b.add(K.box(.16, .008, .07), M.satin(i % 2 ? 0x15191c : 0xffc20e), [-.72 + i * .18, .636, .81]);
    K.truss(b, st, x, .27, -.35, .85, 6.2, 9, .026); for (let i = 1; i < 9; i += 2) b.add(K.box(.95, .025, .95), gy, [x, .27 + i * 6.2 / 9, -.35]); b.add(K.box(.3, 5.9, .3), M.satin(0xd5dce3), [x + side * .12, 3.2, -.5]); K.rod(b, M.metal(), [x, 6.47, -.35], [x, 7.6, -.35], .02); b.add(K.box(.8, .1, .8), st, [x, 6.5, -.35]);
    // propellant tanks, pipes, floodlights
    const tx = side * 3.1; for (const z of [-.75, .55]) { b.add(new T.SphereGeometry(.44, 32, 24), M.paint(0xe9edf2), [tx, .98, z]); for (let i = 0; i < 4; i++) K.rod(b, gy, [tx + Math.cos(i * 1.57 + .8) * .36, .27, z + Math.sin(i * 1.57 + .8) * .36], [tx + Math.cos(i * 1.57 + .8) * .32, .85, z + Math.sin(i * 1.57 + .8) * .32], .025); b.add(new T.TorusGeometry(.445, .012, 8, 40), M.satin(0x1f74d6), [tx, .98, z], [Math.PI / 2, 0, 0]); } b.add(K.tube([[tx - side * .4, .5, .55], [side * 2.3, .36, .55], [side * 1.2, .36, .5], [side * .8, .4, .3]], .04, 30, 10), M.metal(0xb4bbc0, .3));
    for (const z of [-1.5, 1.5]) { K.rod(b, gy, [side * -1.8, .27, z], [side * -1.8, 1.5, z], .03); b.add(K.rbox(.12, .18, .3, .03), M.dark(), [side * -1.8, 1.55, z]).add(K.box(.01, .13, .24), M.glow(0xfff1d0, 1.6), [side * -1.8 + side * .066, 1.55, z]); } b.build(g);
    const arms = [2.9, 4.45].map(y => { const p = new T.Group(), q = new K.Batch(), L = 1.75 - .42 - .4; for (const d of [-.09, .09]) for (const e of [-.08, .08]) K.rod(q, st, [0, e, d], [-side * L, e, d], .018, 6); for (let i = 0; i < 5; i++) K.rod(q, st, [-side * L * i / 5, -.08, .09], [-side * L * (i + 1) / 5, .08, .09], .012, 6); q.add(K.rbox(.1, .26, .3, .03), gy, [-side * L, 0, 0]); q.build(p); p.position.set(x - side * .43, y + .63, 0); g.add(p); return p; });
    return { g, swing: u => arms.forEach(a => { a.rotation.y = side * -1.5 * K.smooth(u); }) };
  };
  LAB.flame = () => {
    const pr = []; for (let i = 0; i <= 28; i++) { const u = i / 28; pr.push([.3 * Math.pow(1 - u, .55) * (1 + .25 * Math.sin(u * 3.1)) + .002, -u]); } const geo = K.lathe(pr, 36), mk = (inner) => new T.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: inner } }, transparent: true, depthWrite: false, side: T.FrontSide,
      vertexShader: 'varying float h;varying vec3 n,w;varying float a;uniform float t;void main(){h=-position.y;a=atan(position.z,position.x);vec3 p=position;float q=sin(h*22.-t*46.+a*3.)*.5+sin(h*13.-t*31.-a*2.)*.5;p.xz*=1.+q*.1*h;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(p,1.);w=-normalize(m.xyz);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'varying float h,a;varying vec3 n,w;uniform float t,k;void main(){float f=pow(abs(dot(normalize(n),normalize(w))),mix(1.3,.8,k));float s=.75+.25*sin(h*26.-t*52.+a*2.);vec3 c=mix(vec3(2.8,2.3,1.5),vec3(2.4,.72,.08),smoothstep(.0,.55,h+(1.-f)*.35*(1.-k)));c=mix(c,vec3(1.5,.16,.02),smoothstep(.45,1.,h)*(1.-k));c=mix(c,vec3(3.4,3.1,2.4),k*(1.-h));gl_FragColor=vec4(c*mix(1.,s,.35),f*(1.-smoothstep(.55,1.,h))*mix(.92,1.,k)*smoothstep(0.,.015,h));}' });
    const g = new T.Group(), a = K.mesh(geo, mk(0), null, null, false), c = K.mesh(geo, mk(1), null, null, false); a.receiveShadow = c.receiveShadow = false; c.scale.set(.5, .55, .5); g.add(a, c);
    g.set = (on, L, t) => { g.visible = on; g.scale.set(1, L, 1); a.material.uniforms.t.value = c.material.uniforms.t.value = t; }; return g;
  };
  /* Soft smoke. Every puff is a function of the clock, so scrubbing the time shows the same picture. */
  LAB.smoke = N => {
    const g = new T.BufferGeometry(), P = new Float32Array(N * 3), A = new Float32Array(N * 3); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('q', new T.BufferAttribute(A, 3));
    const m = new T.ShaderMaterial({ uniforms: { H: { value: 400 } }, transparent: true, depthWrite: false, vertexShader: 'attribute vec3 q;varying vec2 a;uniform float H;void main(){a=q.yz;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=q.x*projectionMatrix[1][1]*H/gl_Position.w;}', fragmentShader: 'varying vec2 a;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;float d=1.-smoothstep(.1,1.,r);float l=.62+.3*(-p.y*1.3-p.x*.7);vec3 c=mix(vec3(l,l*1.01,l*1.03),vec3(1.5,.62,.2),a.y);gl_FragColor=vec4(c,d*a.x);}' });
    const o = new T.Points(g, m), v = new T.Vector2(); o.frustumCulled = false; o.onBeforeRender = r => { r.getDrawingBufferSize(v); m.uniforms.H.value = v.y; };
    o.puff = (i, x, y, z, s, a, hot) => { P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; A[i * 3] = s; A[i * 3 + 1] = a; A[i * 3 + 2] = hot; }; o.done = () => { g.attributes.position.needsUpdate = g.attributes.q.needsUpdate = true; }; return o;
  };
})();

/* ===== models/pod ===== */
/* Magnetic levitation test pod, 4 m long, facing +x, with its guideway. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  LAB.pod = () => {
    const g = new T.Group(), b = new K.Batch();
    const sk = K.livery(2048, 1024, (c, w, h) => {
      c.fillStyle = '#eef2f6'; c.fillRect(0, 0, w, h); for (const f of [0, 1]) { c.save(); if (f) { c.translate(0, h); c.scale(1, -1); } c.fillStyle = '#14324f'; c.fillRect(0, h * .875, w, h); c.fillStyle = '#e8590c'; c.beginPath(); c.moveTo(0, h * .84); c.bezierCurveTo(w * .3, h * .84, w * .6, h * .78, w, h * .7); c.lineTo(w, h * .74); c.bezierCurveTo(w * .6, h * .83, w * .3, h * .875, 0, h * .875); c.fill(); c.strokeStyle = 'rgba(40,60,85,.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(w * .42, h * .62); c.lineTo(w * .42, h * .87); c.lineTo(w * .62, h * .87); c.lineTo(w * .62, h * .6); c.stroke(); c.fillStyle = '#5b6774'; c.fillRect(w * .435, h * .73, 60, 10); c.restore(); }
      c.fillStyle = '#14324f'; c.font = 'italic 800 74px system-ui,sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText('MAG 04', w * .27, h * .745); c.save(); c.translate(w * .27, h * .255); c.rotate(Math.PI); c.fillText('MAG 04', 0, 0); c.restore();
    });
    // lower body with an open cabin; the glass canopy closes it
    g.add(K.mesh(K.hull([[-2, .62, .16, .12, .14, 2.2], [-1.85, .62, .4, .28, .28, 2.6], [-1.3, .62, .62, .42, .38, 3], [-.7, .62, .68, .2, .4, 3.2], [.2, .62, .68, .16, .4, 3.2], [.9, .6, .62, .18, .38, 3], [1.5, .54, .46, .16, .32, 2.7], [1.88, .46, .24, .09, .2, 2.4], [2.02, .42, .06, .03, .06, 2]], { along: 110, round: 64 }), sk));
    g.add(K.mesh(K.hull([[-1.32, .8, .3, .2, .1, 2.4], [-1.1, .76, .5, .52, .1, 2.6], [-.5, .74, .6, .76, .1, 2.6], [.1, .74, .6, .74, .1, 2.6], [.7, .72, .54, .46, .1, 2.5], [1.15, .7, .4, .2, .1, 2.4], [1.36, .68, .2, .06, .05, 2.2]], { along: 60, round: 48, cap: false }), M.glass(0x7fb4cc, .26), null, null, false));
    const fr = M.satin(0x14324f); for (const [x, w0, h0] of [[-.95, .545, .625], [.12, .605, .745]]) { const q = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14, e = 2 / 2.6, c = Math.cos(a), s = Math.sin(a); q.push([x, .74 + Math.pow(s, e) * h0, Math.sign(c) * Math.pow(Math.abs(c), e) * w0]); } b.add(K.tube(q, .026, 50, 8), fr); }
    b.add(K.rbox(.5, .14, .9, .05, 3), M.cloth(0x2a3b4f), [-.5, .72, 0]).add(K.rbox(.14, .62, .9, .06, 3), M.cloth(0x2a3b4f), [-.82, 1.02, 0], [0, 0, .14]).add(K.rbox(.3, .12, .9, .04), fr, [.62, .84, 0], [0, 0, -.5]).add(K.rbox(.01, .13, .34, .004), M.glow(0x57c1ff, 1), [.52, .93, 0], [0, 0, -.5]);
    // levitation skids and magnets
    for (const s of [1, -1]) { b.add(K.rbox(3.1, .1, .16, .04, 3), M.satin(0x22303e), [-.05, .2, s * .52]).add(K.rbox(2.9, .26, .07, .025), M.satin(0x22303e), [-.05, .05, s * .64]); for (let i = 0; i < 9; i++) b.add(K.rbox(.24, .16, .02, .006), M.metal(0xb87333, .35), [-1.3 + i * .31, .05, s * .682]); b.add(K.box(2.9, .012, .02), M.glow(0x2f9bff, 1.4), [-.05, .13, s * .69], [0, 0, 0], [1, 1, 1], true).add(K.hull([[1.42, .56, .02, .02, .02, 2, s * .42], [1.6, .55, .055, .035, .03, 2.2, s * .36], [1.78, .52, .02, .02, .02, 2, s * .25]], { along: 12, round: 16 }), M.glow(0xfff1d0, 2)).add(K.rbox(.04, .05, .24, .015), M.glow(0xff2018, 1.3), [-1.9, .72, s * .2]); }
    b.add(K.extrude([[-1.95, .8], [-1.25, 1.0], [-1.5, 1.42], [-1.85, 1.42]], .035, .012), M.paint(0xe8590c)); b.build(g);
    const p = LAB.cast.passenger(); p.sit(.42); p.g.scale.setScalar(.72); p.g.position.set(-.52, .5, 0); p.g.traverse(o => { o.castShadow = false; }); g.add(p.g); return g;
  };
  LAB.guideway = (b, L, y) => {
    const cc = M.concrete(0xb3b8bb), st = M.metal(0x9aa2a8, .3); b.add(K.extrude([[-.42, -.34], [.42, -.34], [.42, -.1], [.54, -.04], [.54, .02], [-.54, .02], [-.54, -.04], [-.42, -.1]], L, .008).rotateY(Math.PI / 2), cc, [0, y, 0]);
    for (const s of [1, -1]) { b.add(K.box(L, .03, .12), st, [0, y + .035, s * .46]).add(K.box(L, .03, .008), M.glow(0x2f9bff, .7), [0, y - .16, s * .426], [0, 0, 0], [1, 1, 1], true); }
    for (let x = -L / 2 + .25; x < L / 2; x += .36) b.add(K.rbox(.25, .03, .5, .01), M.metal(0xb87333, .4), [x, y + .032, 0]);
    for (let x = -L / 2 + 1.5; x <= L / 2; x += (L - 3) / 4) b.add(K.extrude([[-.5, y - .34], [.5, y - .34], [.3, y - .56], [.24, 0], [-.24, 0], [-.3, y - .56]], .5, .02).rotateY(Math.PI / 2), cc, [x, 0, 0]).add(K.rbox(.8, .1, .9, .03), cc, [x, .04, 0]);
    for (const s of [-1, 1]) b.add(K.rbox(.16, .62, 1.2, .04), M.satin(0xdc143c), [s * (L / 2 - .06), y + .3, 0]).add(K.rbox(.1, .24, .24, .05), M.rubber(), [s * (L / 2 - .2), y + .42, .3]).add(K.rbox(.1, .24, .24, .05), M.rubber(), [s * (L / 2 - .2), y + .42, -.3]);
  };
})();

/* ===== models/jet ===== */
/* Twin-engine passenger jet, 37 m long, facing +x, and airport scenery. Real proportions in metres. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, X0 = -19.5, X1 = 17.5, R = 1.98, CY = 3.75;
  LAB.jet = () => {
    const g = new T.Group(), b = new K.Batch(), wt = M.paint(0xf1f4f8), bl = M.paint(0x0b4fb3), gr = M.metal(0xb9c2ca, .35), wheels = [], fans = [], spoil = [];
    const skin = K.livery(4096, 1024, (c, w, h) => {
      const X = x => (x - X0) / (X1 - X0) * w, Y = v => h * (1 - v); c.fillStyle = '#f6f8fb'; c.fillRect(0, 0, w, h);
      for (const f of [0, 1]) {
        c.save(); if (f) { c.translate(0, h); c.scale(1, -1); }
        c.fillStyle = '#c3ccd6'; c.fillRect(0, Y(.14), w, h); c.fillStyle = '#0b4fb3'; c.beginPath(); c.moveTo(0, Y(.5)); c.lineTo(X(-12.5), Y(.5)); c.bezierCurveTo(X(-10), Y(.28), X(-5), Y(.17), X(9), Y(.165)); c.bezierCurveTo(X(0), Y(.13), X(-8), Y(.13), 0, Y(.12)); c.fill(); c.fillStyle = '#ffc20e'; c.beginPath(); c.moveTo(X(-12.5), Y(.5)); c.bezierCurveTo(X(-10), Y(.28), X(-5), Y(.17), X(9), Y(.165)); c.bezierCurveTo(X(-5), Y(.185), X(-9), Y(.3), X(-11.6), Y(.5)); c.fill();
        c.strokeStyle = 'rgba(70,85,105,.28)'; c.lineWidth = 2; for (let x = -15; x < 15; x += 3) { c.beginPath(); c.moveTo(X(x), Y(0)); c.lineTo(X(x), Y(.5)); c.stroke(); }
        for (let x = -12.6; x < 12; x += .53) { if ([[-12.9, 1.1], [.4, .7], [11.5, 1.4]].some(d => Math.abs(x - d[0]) < d[1])) continue; c.fillStyle = '#d5dce4'; c.beginPath(); c.ellipse(X(x), Y(.285), 18, 22, 0, 0, 7); c.fill(); c.fillStyle = '#16222f'; c.beginPath(); c.ellipse(X(x), Y(.285), 13, 17, 0, 0, 7); c.fill(); }
        c.strokeStyle = '#6c7987'; c.lineWidth = 4; for (const x of [12.1, -13.2]) c.strokeRect(X(x - .42), Y(.335), .84 / 37 * w, h * .15); for (const x of [.1, .75]) c.strokeRect(X(x - .25), Y(.32), .5 / 37 * w, h * .08);
        // cockpit windows
        c.fillStyle = '#0d151e'; c.strokeStyle = '#8d99a6'; c.lineWidth = 5; for (const q of [[[14.05, .37], [14.6, .385], [14.72, .325], [14.05, .315]], [[14.72, .388], [15.2, .405], [15.35, .335], [14.84, .327]], [[15.32, .41], [15.72, .497], [16.1, .497], [15.5, .34]]]) { c.beginPath(); q.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); c.closePath(); c.fill(); c.stroke(); }
        c.restore();
      }
      c.fillStyle = '#0b4fb3'; c.font = '800 88px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SKYLAB', X(6.6), Y(.365)); c.save(); c.translate(X(6.6), Y(.635)); c.rotate(Math.PI); c.fillText('SKYLAB', 0, 0); c.restore();
    });
    g.add(K.mesh(K.hull([[X0, CY + 1.05, .16, .16, .16, 2], [-17.5, CY + .85, .6, .62, .68, 2], [-14.5, CY + .5, 1.2, 1.28, 1.3, 2], [-11, CY + .15, 1.72, 1.8, 1.8, 2], [-7.5, CY, R, R, R, 2], [11, CY, R, R, R, 2], [13.2, CY - .03, 1.84, 1.86, 1.9, 2], [15, CY - .2, 1.48, 1.42, 1.6, 2], [16.4, CY - .42, .98, .84, 1.08, 2], [17.2, CY - .56, .5, .4, .56, 2], [X1, CY - .62, .08, .07, .08, 2]], { along: 190, round: 72 }), skin));
    b.add(K.hull([[-5, 2.35, .5, .3, .3, 2.6], [-3, 2.2, 1.7, .5, .55, 3], [1, 2.15, 1.95, .6, .6, 3], [4.5, 2.25, 1.6, .5, .5, 3], [6.5, 2.4, .4, .2, .2, 2.4]], { along: 30 }), M.paint(0xc3ccd6)); // wing box fairing
    for (const s of [1, -1]) {
      const sw = 8.7, sp = 15.6; b.add(K.wing({ c0: 6.6, c1: 1.6, span: sp, sweep: sw, dih: 1.35, t0: .125, t1: .1, side: s, steps: 10 }), M.satin(0xd7dee6), [4.4, 2.35, s * 1.2]);
      b.add(K.wing({ c0: 1.6, c1: .6, span: 2.3, sweep: 1.5, t0: .09, up: true }), bl, [4.4 - sw, 2.35 + 1.33, s * (1.2 + sp)], [s * .22, 0, 0]);
      const at = (u, k, dy) => [4.4 - sw * u - K.lerp(6.6, 1.6, u) * k, 2.35 + 1.35 * u + dy, s * (1.2 + sp * u)]; for (const u of [.3, .5, .68]) b.add(K.hull([[-1.5, 0, .02, .02, .03, 2], [-.4, 0, .14, .1, .18, 2], [.8, 0, .12, .08, .16, 2], [1.5, 0, .02, .02, .03, 2]], { along: 12, round: 14 }), M.satin(0xd7dee6), at(u, .85, -.18)); // flap track fairings
      for (const [u0, u1] of [[.16, .32], [.34, .5], [.52, .66]]) { const p = at(u0, .62, .3), q = at(u1, .62, .19), L = Math.hypot(q[0] - p[0], q[2] - p[2]), o = new T.Group(), h = new T.Group(); o.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); o.rotation.y = Math.atan2(q[0] - p[0], q[2] - p[2]); h.add(K.mesh(K.rbox(.62, .05, L * .96, .02).translate(-.31, 0, 0), wt)); o.add(h); g.add(o); spoil.push(h); }
      b.add(K.wing({ c0: 3.4, c1: 1.3, span: 5.4, sweep: 3.1, dih: .55, t0: .1, side: s }), M.satin(0xd7dee6), [-14.2, CY + 1.0, s * .7]);
      // engine: nacelle, fan, spinner, exhaust, pylon
      const ex = 6.6, ey = 1.95, ez = s * 5.6; b.add(K.xlathe([[.98, 0], [1.05, .1], [1.13, .08], [1.2, -.25], [1.24, -1.0], [1.18, -2.1], [1.0, -3.1], [.94, -3.1], [.98, -2.4], [.98, -.4], [.98, 0]], 56), wt, [ex, ey, ez]).add(K.xlathe([[.965, -.02], [1.03, .105], [1.09, .125], [1.145, .07], [1.17, -.1], [1.16, -.1], [1.05, -.02]], 56), M.metal(0xdfe5ea, .16), [ex, ey, ez]).add(K.xlathe([[0, -4.5], [.12, -4.35], [.42, -3.5], [.62, -2.9], [.72, -2.6], [.6, -2.4]], 40), M.metal(0x8b7a6a, .35), [ex, ey, ez]).add(K.xlathe([[.975, -.3], [.975, -.75], [0, -.76]], 40), M.dark(), [ex, ey, ez]);
      b.add(K.extrude([[4.9, 2.95], [6.0, 3.1], [2.6, 3.35], [1.2, 3.0], [2.4, 2.7]], .3, .08), wt, [0, 0, ez]).add(new T.TorusGeometry(1.205, .018, 6, 60), M.satin(0x0b4fb3), [ex - .5, ey, ez], [0, Math.PI / 2, 0]);
      const f = new T.Group(), fb = new K.Batch(), bd = K.loft([[.2, .35, .1], [.55, .3, .55], [.93, .3, .95]].map(([r, c, tw]) => [[-.5, -.02], [0, -.045], [.5, -.012], [.5, .012], [0, .02], [-.5, .02]].map(([a, t]) => { const x = a * c, z = t * c * 1.4; return [x * Math.cos(tw) - z * Math.sin(tw), r, x * Math.sin(tw) + z * Math.cos(tw)]; }))); for (let i = 0; i < 22; i++) fb.add(bd, M.metal(0x59636c, .3), [0, 0, 0], [i * Math.PI / 11, 0, 0]); fb.add(K.xlathe([[0, .55], [.1, .45], [.22, .18], [.27, -.1]], 32), M.dark()).add(K.tube([[.5, .06, 0], [.4, 0, .13], [.3, -.17, .02], [.2, 0, -.225]], .02, 24, 6), M.satin(0xffffff)); fb.build(f); f.position.set(ex - .45, ey, ez); g.add(f); fans.push(f);
      // main landing gear
      const mx = -1.5, mz = s * 3.3; K.rod(b, gr, [mx, 2.4, mz], [mx, .6, mz], .13, 16); K.rod(b, gr, [mx, 1.0, mz], [mx, 2.3, mz - s * 1.1], .06, 10); b.add(K.rbox(.1, 1.1, .9, .03), wt, [mx + .1, 1.75, mz + s * .3]); b.add(K.zcyl(.08, .08, .9, 12), gr, [mx, .57, mz]);
      b.add(new T.SphereGeometry(.1, 12, 10), M.glow(s > 0 ? 0x18c060 : 0xff2018, 2), [4.4 - sw + .1, 3.72, s * (1.2 + sp)]);
    }
    b.add(K.wing({ c0: 5.6, c1: 2.1, span: 6.1, sweep: 4.9, t0: .1, up: true, steps: 8 }), bl, [-12.4, CY + 1.55, 0]).add(K.extrude([[-12.6, CY + 1.6], [-9.2, CY + 1.75], [-13.4, CY + 3.1]], .22, .08), bl).add(new T.TorusGeometry(.62, .13, 10, 40), M.satin(0xffc20e), [-16.7, CY + 4.7, 0]);
    b.add(K.xlathe([[0, .1], [.12, .05], [.13, -.1]], 16), M.dark(), [X0, CY + 1.05, 0]);
    // nose gear
    K.rod(b, gr, [12.9, 2.1, 0], [13.1, .5, 0], .1, 14); K.rod(b, gr, [13, 1.1, 0], [12.1, 2.0, 0], .05, 10); b.add(K.zcyl(.06, .06, .5, 12), gr, [13.1, .42, 0]).add(K.rbox(.9, .8, .05, .02), wt, [12.8, 1.65, .42]).add(K.rbox(.9, .8, .05, .02), wt, [12.8, 1.65, -.42]).add(new T.SphereGeometry(.12, 14, 10), M.glow(0xfff1d0, 2.4), [13.2, 1.25, 0]);
    b.build(g);
    const tw = r => K.once('jw' + r, () => { const q = new K.Batch(); q.add(K.zlathe([[r * .5, -.17], [r * .85, -.2], [r, -.13], [r, .13], [r * .85, .2], [r * .5, .17]], 36), M.rubber()).add(K.zcyl(r * .5, r * .5, .3, 24), M.metal(0xc3c9cd, .35)); for (let i = 0; i < 6; i++) q.add(K.zcyl(r * .09, r * .09, .32, 10), M.dark(), [Math.cos(i * 1.047) * r * .32, Math.sin(i * 1.047) * r * .32, 0]); return q; });
    for (const [x, z, r] of [[-1.5, 2.95, .57], [-1.5, 3.65, .57], [-1.5, -2.95, .57], [-1.5, -3.65, .57], [13.1, .24, .42], [13.1, -.24, .42]]) { const o = tw(r).build(new T.Group()); o.position.set(x, r, z); o.r = r; g.add(o); wheels.push(o); }
    return { g, pose: (d, t, air) => { wheels.forEach(o => { o.rotation.z = -d / o.r; }); fans.forEach(o => { o.rotation.x = t * 5; }); spoil.forEach(o => { o.rotation.z = -.85 * air; }); } };
  };
  LAB.tower = () => {
    const g = new T.Group(), b = new K.Batch(), c = M.concrete(0xc3c8cb), d = M.satin(0x20344c); b.add(K.lathe([[2.1, 0], [1.6, 3], [1.35, 10], [1.5, 13], [2.6, 14.6], [2.9, 15.2], [0, 15.2]], 40), c).add(K.cyl(3.3, 2.75, 2.1, 12, 1), M.glass(0x4f7f99, .72), [0, 16.3, 0]).add(K.lathe([[0, 1.1], [2, .75], [3.6, .3], [3.6, 0], [0, 0]], 12), d, [0, 17.35, 0]).add(K.cyl(3.0, 3.0, .15, 40), d, [0, 15.25, 0]); for (let i = 0; i < 12; i++) { const a = (i + .5) * Math.PI / 6; K.rod(b, d, [Math.cos(a) * 2.8, 15.3, Math.sin(a) * 2.8], [Math.cos(a) * 3.32, 17.35, Math.sin(a) * 3.32], .06, 6); } K.rod(b, d, [0, 18.3, 0], [0, 21.4, 0], .06); b.add(K.rbox(2.2, .5, .2, .08), M.satin(0xffffff), [0, 19.4, 0]).add(new T.SphereGeometry(.18, 14, 10), M.glow(0xff2018, 2), [0, 21.5, 0]);
    for (let y = 2.5; y < 13; y += 2.6) b.add(K.rbox(.7, 1.1, .3, .05), M.glass(0x2d4a5e, .85), [0, y, 1.5 + (y < 6 ? .15 : 0)]); b.add(K.rbox(13, 3.4, 6, .12), M.concrete(0xd5d9dc), [6.5, 1.7, -.6]).add(K.box(12, 1.3, .1), M.glass(0x2d4a5e, .85), [6.6, 2, 2.45]).add(K.rbox(13.4, .3, 6.4, .1), d, [6.5, 3.5, -.6]); b.build(g); g.userData.r = 16; return g;
  };
  LAB.hangar = () => { const g = new T.Group(), b = new K.Batch(), p = [], N = 14; for (let i = 0; i <= N; i++) { const a = Math.PI * i / N; p.push([Math.cos(a) * 9, Math.sin(a) * 7.6]); } b.add(K.extrude(p, 11, .1), M.satin(0xb7c3ce), [0, 0, 0]).add(K.extrude(p.map(q => [q[0] * .86, q[1] * .84]), .2, .04), M.satin(0x20344c), [0, 0, 5.55]); for (let i = -4; i <= 4; i++) b.add(K.box(.08, Math.sqrt(Math.max(0, 1 - (i * 1.6 / 7.8) ** 2)) * 6.3, .1), M.satin(0x55697f), [i * 1.6, Math.sqrt(1 - (i * 1.6 / 7.8) ** 2) * 3.15, 5.7]); for (const z of [-3.6, 0, 3.6]) { const q = p.map(e => [e[0] * 1.012, e[1] * 1.012, z]); b.add(K.tube(q, .12, 40, 8), M.satin(0x8b99a7)); } b.build(g); g.userData.r = 11; return g; };
})();

/* ===== tabs/1-speeding-up ===== */
/* Tab 1: a racing car gains velocity steadily. The board keeps one velocity arrow for every second. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, HALF = 6.6, VS = .33, X0 = -4.75;
  LAB.tabs.push({
    nav: 'Speeding up', title: 'What is acceleration?', table: true, tableTitle: 'Velocity every second', hold: 3.5,
    explain: 'Acceleration tells you how quickly velocity changes. It is the change in velocity divided by the time taken: a = (v − u) ÷ t.',
    params: [
      { key: 'u', type: 'range', label: 'Initial velocity, u', min: 0, max: 10, step: 2, dec: 0, unit: 'm/s', def: 0, physical: true },
      { key: 'v', type: 'range', label: 'Final velocity, v', min: 10, max: 30, step: 2, dec: 0, unit: 'm/s', def: 24, physical: true },
      { key: 'T', type: 'range', label: 'Time taken, t', min: 2, max: 6, step: 1, dec: 0, unit: 's', def: 4, physical: true },
      { key: 'time', type: 'time', label: 'Clock (drag to scrub)', min: 0, max: 6, step: .05, dec: 2, unit: 's' }
    ],
    reads: [{ k: 'v', label: 'Velocity now', c: 'cyan' }, { k: 'd', label: 'Change since the start', c: 'amber' }, { k: 't', label: 'Time' }, { k: 'a', label: 'Acceleration', c: 'amber' }],
    steps: ['Press Start and watch the blue velocity arrow grow.', 'Look at the board. The red part is the velocity gained in each second.', 'Keep u and v the same, but take more time. What happens to the acceleration?', 'Set u and v both to 10 m/s. The car is moving, but what is its acceleration?'],
    remember: ['Acceleration = change in velocity ÷ time taken.', 'Its SI unit is metre per second squared, m/s².', '6 m/s² means the velocity changes by 6 m/s in every second.', 'Velocity includes direction, so a turning car also accelerates.'],
    auto: [
      { set: { u: 0, v: 24, T: 4 }, say: '24 m/s gained in 4 s: 6 m/s in every second.' },
      { set: { u: 0, v: 24, T: 6 }, say: 'The same change in more time: the acceleration is smaller.' },
      { set: { u: 10, v: 10, T: 4 }, say: 'Moving at a steady 10 m/s: no change in velocity, so zero acceleration.' }
    ],
    note: 'The view travels with the car. The acceleration is kept steady.',
    build() {
      const { scene, root } = LAB.engine.stage(15), b = new K.Batch(), rl = LAB.roller(root, HALF), L = HALF * 2, BL = 2.42, TX = -.92;
      K.base(b, L, -9.4, 2.45, -.02); b.add(K.box(L, 1.2, .1), M.satin(0x0a3058), [0, -.62, 2.38]);
      const road = K.strip(L, 5.6, 8, 1024, 716, (g, w, h) => { g.fillStyle = '#4a4f55'; g.fillRect(0, 0, w, h); K.noise(g, w, h, 26000, 2, .13); g.fillStyle = 'rgba(16,18,20,.28)'; g.fillRect(0, h * .34, w, h * .09); g.fillRect(0, h * .69, w, h * .09); g.fillStyle = '#e9edf0'; g.fillRect(0, h * .055, w, h * .02); g.fillRect(0, h * .925, w, h * .02); g.fillRect(0, h * .2, w * .4, h * .016); });
      road.position.set(0, 0, -.35); root.add(road); rl.tex(road.tex, 8);
      for (const z of [-3.42, 2.34]) { const q = K.strip(L, z < 0 ? .55 : .2, 4, 512, 64, (g, w, h) => { g.fillStyle = '#f2f4f6'; g.fillRect(0, 0, w, h); g.fillStyle = '#d0202e'; g.fillRect(0, 0, w / 2, h); }); q.position.set(0, .012, z); root.add(q); rl.tex(q.tex, 4); }
      const gr = K.strip(L, 5.7, 12, 1024, 486, (g, w, h) => { g.fillStyle = '#55803f'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, 0, w / 2, h); K.noise(g, w, h, 40000, 6, .16); }); gr.position.set(0, .004, -6.5); root.add(gr); rl.tex(gr.tex, 12); b.build(root);
      rl.tile(() => { const g = new T.Group(), q = new K.Batch(), m = M.metal(0xb4bbc0, .38); for (const y of [.34, .62]) q.add(K.extrude([[-.03, -.11], [.02, -.11], [.05, -.05], [.02, 0], [.05, .05], [.02, .11], [-.03, .11]], 16, .004).rotateY(-Math.PI / 2), m, [0, y, -4.05]); for (let x = -7; x < 8; x += 2) q.add(K.box(.08, .8, .1), M.satin(0x55616d), [x, .4, -4.14]); return q.build(g); }, 16);
      rl.add(LAB.grandstand(13), 4, 60).position.z = -5.9; rl.add(LAB.grandstand(13), 18, 60).position.z = -5.9;
      const tr = LAB.trees([[-5, 0, -7.4, .95], [-1.4, 0, -6.4, .8], [2.5, 0, -7.6, 1], [6, 0, -6.6, .85]], 9); tr.userData.r = 9; rl.add(tr, -16, 60);
      const tyres = new T.Group(), tb = new K.Batch(); for (let i = 0; i < 14; i++) for (let k = 0; k < 4; k++) tb.add(new T.TorusGeometry(.2, .1, 10, 20), k % 2 ? M.satin(0xd0202e) : M.satin(0xf2f4f6), [-3.9 + i * .6, .1 + k * .2, -4.62], [Math.PI / 2, 0, 0]); tb.build(tyres); rl.add(tyres, -16, 60);
      // start gantry
      const gt = new T.Group(), gb = new K.Batch(), dk = M.satin(0x20344c); K.truss(gb, dk, 0, 0, -3.8, .32, 4.1, 7, .02); gb.add(K.rbox(.5, .7, 3.6, .05), M.satin(0x0a3058), [0, 3.9, -2.1]).add(K.rbox(.52, .09, 3.62, .03), M.satin(0xffc20e), [0, 3.52, -2.1]); for (let i = 0; i < 5; i++) gb.add(K.rbox(.1, .3, .3, .05), M.dark(), [-.28, 3.92, -3.3 + i * .6]).add(new T.SphereGeometry(.1, 18, 12), M.glow(0x1fd46a, 1.8), [-.32, 3.92, -3.3 + i * .6]); gb.build(gt); gt.userData.r = 2;
      const line = new T.Group(); line.add(K.mesh(new T.PlaneGeometry(.8, 5).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ roughness: .8, map: K.canvasTex(64, 400, (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 25; j++) { g.fillStyle = (i + j) % 2 ? '#fff' : '#15191c'; g.fillRect(i * 16, j * 16, 16, 16); } }) }), [0, .01, -.35], null, false)); line.userData.r = 1; rl.add(gt, 3.3); rl.add(line, 3.3);
      // board with one velocity arrow per second
      const bd = new T.Group(), bt = K.canvasTex(3168, 580, (g, w, h) => {
        const px = w / L, X = v => (X0 + v * VS + HALF) * px, Y = i => (BL / 2 - (.8 - i * .29)) / BL * h; g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle';
        for (let i = 0; i < 7; i++) { if (i % 2 === 0) { g.fillStyle = '#eef3f9'; g.fillRect(0, Y(i) - .145 * px, w, .29 * px); } g.fillStyle = '#002147'; g.font = '700 46px system-ui,sans-serif'; g.textAlign = 'right'; g.fillText(i + ' s', X(0) - 26, Y(i) + 2); }
        for (let v = 0; v <= 30; v += 2) { g.fillStyle = v % 10 ? '#d5dee9' : '#8b9bb0'; g.fillRect(X(v) - 1.5, h * .12, 3, h * .88); } g.fillStyle = '#002147'; g.textAlign = 'center'; g.font = '700 44px system-ui,sans-serif'; for (let v = 0; v <= 30; v += 10) g.fillText(v + (v ? ' m/s' : ''), X(v), h * .062);
      }); bd.add(K.mesh(new T.PlaneGeometry(L - .1, BL - .06), new T.MeshStandardMaterial({ map: bt, color: 0xb8b8b8, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: .12, roughness: .7 }), [0, 0, .031], null, false), K.mesh(K.rbox(L, BL, .06, .02), M.satin(0x0a3058)));
      const rows = []; for (let i = 0; i < 7; i++) { const y = .8 - i * .29, bar = K.mesh(K.cyl(.045, .045, 1, 16).rotateZ(Math.PI / 2).translate(.5, 0, 0), M.glow(K.VEL, .7), [X0, y, .09], null, false), ar = K.arrow(K.ACC, .045); ar.position.set(X0, y, .09); bd.add(bar, ar); rows.push({ bar, ar }); }
      bd.position.set(0, -.06 - Math.cos(TX) * BL / 2, 2.42 - Math.sin(TX) * BL / 2); bd.rotation.x = TX; root.add(bd);
      const car = LAB.raceCar(), va = K.arrow(K.VEL, .065), aa = K.arrow(K.ACC, .065); va.position.set(-.3, 1.42, .2); aa.position.set(-.3, 1.82, .2); car.g.position.z = .25; root.add(car.g, va, aa);
      const s = LAB.timed({
        scene, root, cam: { target: [0, .12, .6], dir: [0, .47, 1], w: 13.9, h: 7.5, min: .3, max: 1.3, floor: -.3, wNarrow: 11 }, tmax: 4,
        a: () => (s.P.v - s.P.u) / s.P.T, V: (t = s.t) => s.P.u + s.a() * t, S: () => s.P.u * s.t + s.a() * s.t * s.t / 2,
        reset() { s.tmax = s.P.T; s.restart(); },
        sync() {
          const d = s.S(), a = s.a(); rl.set(d); car.pose(d, a); va.setLen(s.V() * .11); aa.setLen(a * .26);
          rows.forEach((r, i) => { const on = i <= s.t + 1e-6 && i <= s.tmax, p = i ? s.V(i - 1) : s.P.u, dv = i ? a : 0; r.bar.visible = on && p > .01; r.bar.scale.x = Math.max(.001, p * VS); r.ar.position.x = X0 + p * VS; if (on) r.ar.setLen(dv * VS); else r.ar.visible = false; });
        },
        clock: () => 't = ' + F(s.t) + ' s',
        read() {
          const { u, v, T: TT } = s.P, a = s.a(), A = F(a, 2) + ' m/s²', rw = []; for (let i = 0; i <= s.tmax; i++) rw.push(i <= s.t + 1e-6 ? [i + ' s', F(s.V(i)) + ' m/s', i ? LAB.sg(a) + ' m/s' : '-'] : [i + ' s', '…', '…']);
          return { r: { v: F(s.V()) + ' m/s', d: LAB.sg(s.V() - u) + ' m/s', t: F(s.t, 2) + ' s', a: A },
            verdict: a === 0 ? ['rest', `(${v} − ${u}) ÷ ${TT} = 0 m/s²`, 'The car moves, but its velocity does not change. Its acceleration is zero.'] : ['info', `(${v} − ${u}) ÷ ${TT} = ${A}`, s.done ? `The velocity changed by ${v - u} m/s in ${TT} s.` : `The velocity grows by ${F(a, 2)} m/s in every second.`],
            table: { head: ['Time', { t: 'Velocity', c: 'cyan' }, { t: 'Change in 1 s', c: 'amber' }], rows: rw } };
        }
      });
      s.labels = [{ cls: 'cyan', text: () => 'v = ' + F(s.V()) + ' m/s', at: v => v.set(.95 + s.V() * .11, 1.42, .2), lift: -10, pr: 3 }, { cls: 'amber', text: () => s.a() ? 'a = ' + F(s.a(), 2) + ' m/s²' : 'a = 0', at: v => v.set(-.3 + s.a() * .13, 1.9, .2), lift: 8, pr: 4 }];
      return s;
    }
  });
})();

/* ===== tabs/2-slowing-down ===== */
/* Tab 2: a train brakes steadily and stops at the station sign. Acceleration points against the motion. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, HALF = 15;
  LAB.tabs.push({
    nav: 'Slowing down', title: 'Negative acceleration', table: true, tableTitle: 'Velocity while braking', hold: 3.5,
    explain: 'Slowing down is also a change in velocity. The train moves in the positive direction, so its velocity change and its acceleration are negative. This is often called deceleration.',
    params: [
      { key: 'u', type: 'range', label: 'Velocity when the brakes go on', min: 10, max: 30, step: 5, dec: 0, unit: 'm/s', def: 20, physical: true },
      { key: 'T', type: 'range', label: 'Time taken to stop', min: 10, max: 30, step: 5, dec: 0, unit: 's', def: 20, physical: true },
      { key: 'time', type: 'time', label: 'Clock (drag to scrub)', min: 0, max: 30, step: .1, unit: 's' }
    ],
    reads: [{ k: 'v', label: 'Velocity now', c: 'cyan' }, { k: 'd', label: 'Change since braking began', c: 'amber' }, { k: 't', label: 'Time' }, { k: 'a', label: 'Acceleration', c: 'amber' }],
    steps: ['Press Start. Compare the directions of the two arrows.', 'Watch the blue arrow shrink while the red arrow stays the same.', 'Set a shorter time to stop. How does the red arrow change?', 'Set the largest velocity and the shortest time. This is the hardest braking here.'],
    remember: ['Here, a negative sign means that the acceleration points against the motion.', 'When velocity and acceleration point in opposite directions, an object slows down.', 'Final velocity 0 means: change = 0 − u.'],
    auto: [
      { set: { u: 20, T: 20 }, say: 'From 20 m/s to rest in 20 s: −1 m/s in every second.' },
      { set: { u: 20, T: 10 }, say: 'Half the time to stop: twice the size of the acceleration.' },
      { set: { u: 30, T: 30 }, say: 'Faster at first, but with more time: the acceleration is −1 m/s² again.' }
    ],
    note: 'The view travels with the train. Playback is 2 times faster.',
    build() {
      const { scene, root } = LAB.engine.stage(34), b = new K.Batch(), rl = LAB.roller(root, HALF), L = HALF * 2;
      K.base(b, L, -10.5, 5, -.42, 2.2); b.add(K.box(L, .2, 1.4), M.concrete(0x9aa1a5), [0, -.33, 4.2]); LAB.railway(b, L); for (const y of [5.34, 6.0]) b.add(K.cyl(.018, .018, L, 8).rotateZ(Math.PI / 2), M.dark(), [0, y, 0]); b.build(root);
      const bal = K.strip(L, 4.4, 6, 1024, 750, (g, w, h) => { g.fillStyle = '#8a8580'; g.fillRect(0, 0, w, h); K.noise(g, w, h, 60000, 8, .34); for (let i = 0; i < 10; i++) { g.fillStyle = '#c3c5c4'; g.fillRect(i * w / 10 + 18, h * .2, 44, h * .6); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(i * w / 10 + 62, h * .2, 7, h * .6); g.fillStyle = '#4a5058'; for (const q of [.328, .672]) g.fillRect(i * w / 10 + 26, h * q - 26, 28, 52); } }); bal.position.set(0, -.16, 0); root.add(bal); rl.tex(bal.tex, 6);
      const gr = K.strip(L, 8.4, 16, 1024, 512, (g, w, h) => { g.fillStyle = '#5b8745'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, 0, w / 2, h); K.noise(g, w, h, 40000, 6, .16); }); gr.position.set(0, -.2, -6.35); root.add(gr); rl.tex(gr.tex, 16);
      const fs = K.strip(L, 2.8, 10, 1024, 256, (g, w, h) => { g.fillStyle = '#6f9455'; g.fillRect(0, 0, w, h); K.noise(g, w, h, 30000, 9, .2); }); fs.position.set(0, -.19, 3.55); root.add(fs); rl.tex(fs.tex, 10);
      const st = rl.add(LAB.station(), 0), masts = [0, 40].map(x => rl.add(LAB.mast(), x, 80));
      const deco = [[LAB.trees([[-13, -.2, -8, 1.5], [-6, -.2, -6.6, 1.25], [1, -.2, -8.4, 1.6], [9, -.2, -7, 1.3], [15, -.2, -8.3, 1.5]], 9), 16, 80], [LAB.trees([[-12, -.2, -7, 1.4], [-3, -.2, -8.3, 1.55], [13, -.2, -7.4, 1.4]], 5), 56, 80]].map(([g, x, P]) => { g.userData.r = 19; return rl.add(g, x, P); });
      const hs = new T.Group(), hb = new K.Batch(); LAB.house(hb, 4, -.2, -7.6); hb.build(hs); deco.push(rl.add(hs, 56, 80));
      const tr = LAB.train(); K.clip(tr.g, HALF); root.add(tr.g); const va = K.arrow(K.VEL, .15), aa = K.arrow(K.ACC, .15); va.position.set(-1.5, 5.0, 1.75); aa.position.set(-1.5, 5.0, 1.75); root.add(va, aa);
      const s = LAB.timed({
        scene, root, tmax: 20, rate: () => 2, cam: { target: [0, 1.75, -.5], dir: [0, .4, 1], w: 31, h: 13.6, min: .3, max: 1.3, floor: 0, wNarrow: 25 },
        a: () => -s.P.u / s.P.T, V: (t = s.t) => s.P.u + s.a() * t, S: () => s.P.u * s.t + s.a() * s.t * s.t / 2,
        reset() { s.tmax = s.P.T; st.userData.x0 = 9.6 + s.P.u * s.P.T / 2; s.restart(); }, // braking distance = area under a steadily falling velocity
        sync() {
          const d = s.S(); rl.set(d); tr.roll(d); const p = st.position.x; for (const o of masts) if (o.position.x > p - 42.5 && o.position.x < p + 4) o.visible = false;
          for (const o of deco) if (o.position.x + 19 > p - 41 && o.position.x - 19 < p + 3 && p < 60) o.visible = o.position.x - 19 > p + 3 || (p > HALF + 45);
          va.setLen(s.done ? 0 : s.V() * .36); aa.setLen(s.done ? 0 : s.a() * 3.2);
        },
        clock: () => 't = ' + F(s.t) + ' s',
        read() {
          const { u, T: TT } = s.P, a = s.a(), A = F(a, 2) + ' m/s²', rw = []; for (let i = 0; i <= 5; i++) { const t = TT * i / 5; rw.push(t <= s.t + 1e-6 ? [F(t, 0) + ' s', F(s.V(t)) + ' m/s', i ? F(a * TT / 5) + ' m/s' : '-'] : [F(t, 0) + ' s', '…', '…']); }
          return { r: { v: F(s.done ? 0 : s.V()) + ' m/s', d: F(s.done ? -u : s.V() - u) + ' m/s', t: F(s.t) + ' s', a: s.done ? '0 (stopped)' : A }, verdict: ['info', `(0 − ${u}) ÷ ${TT} = ${A}`, s.done ? 'The train is at rest. The braking is over, so the acceleration is now zero.' : 'Velocity points forward. Acceleration points backward, so the train slows down.'],
            table: { head: ['Time', { t: 'Velocity', c: 'cyan' }, { t: `Change in ${TT / 5} s`, c: 'amber' }], rows: rw } };
        }
      });
      s.labels = [{ cls: 'cyan', text: () => s.done ? 'At rest, v = 0' : 'Velocity ' + F(s.V()) + ' m/s', at: v => v.set(s.done ? 0 : 2.6, 5.2, 1.75), lift: 6, pr: 4 }, { cls: 'amber', text: () => s.done ? '' : 'Acceleration ' + F(s.a(), 2) + ' m/s²', at: v => v.set(-5.2, 5.2, 1.75), lift: 6, pr: 3 }];
      return s;
    }
  });
})();

/* ===== tabs/3-measure ===== */
/* Tab 3: a cart rolls down a ramp through two light gates. Gate readings give u, v and t. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, LT = 1.72, PX = .86, PY = .078, XF = -1.5, G1 = -1.25, W = .05, STOP = -.1, JX = -1.52;
  function rig(b2) { // track, in its own tilted frame: the running surface is y = 0 and +x points down the slope
    const al = M.metal(0xb4bbc2, .55), prof = [[-.055, -.012], [-.055, .004], [-.048, .004], [-.044, 0], [-.024, 0], [-.022, -.003], [-.016, -.003], [-.014, 0], [.014, 0], [.016, -.003], [.022, -.003], [.024, 0], [.044, 0], [.048, .004], [.055, .004], [.055, -.012], [.03, -.014], [.03, -.034], [-.03, -.034], [-.03, -.014]];
    b2.add(K.extrude(prof, LT, .0008).rotateY(Math.PI / 2), al, [-LT / 2 + .02, 0, 0]);
    for (const x of [-LT + .012, .028]) b2.add(K.rbox(.018, .044, .114, .004), M.satin(0x20344c), [x, -.014, 0]);
    b2.add(K.rbox(.022, .05, .07, .005), M.satin(0xdc143c), [-.02, .024, 0]).add(K.cyl(.011, .011, .03, 20).rotateZ(Math.PI / 2), M.rubber(), [-.044, .03, 0]); // stop with a rubber bumper
    b2.add(K.rbox(.02, .06, .05, .005), M.satin(0x20344c), [-1.665, .03, 0]).add(K.cyl(.006, .006, .05, 14).rotateZ(Math.PI / 2), M.metal(), [-1.635, .032, 0]);
  }
  LAB.cart = () => {
    const g = new T.Group(), b = new K.Batch(), dk = M.dark(), wh = []; b.add(K.rbox(.15, .02, .076, .006, 3), M.paint(0x1f5fa8), [0, .027, 0]).add(K.rbox(.13, .006, .066, .002), dk, [0, .0385, 0]);
    for (const x of [-.042, .03]) b.add(K.rbox(.04, .016, .056, .003), M.metal(0xb9c0c6, .22), [x, .049, 0]); for (const s of [1, -1]) b.add(K.rbox(.01, .02, .07, .003), M.satin(0xffc20e), [s * .077, .028, 0]).add(K.cyl(.0055, .0055, .02, 16).rotateZ(Math.PI / 2), M.metal(), [s * .088, .029, 0]);
    b.add(K.rbox(.056, .008, .012, .002), dk, [-.006, .06, 0]).add(K.box(W, .062, .0022), M.matte(0x182c46), [-.006, .092, 0]).add(K.box(W, .012, .0026), M.satin(0xffc20e), [-.006, .117, 0]); b.build(g);
    const q = K.once('cartwheel', () => { const w = new K.Batch(); w.add(K.zlathe([[.004, -.004], [.0128, -.004], [.014, -.002], [.014, .002], [.0128, .004], [.004, .004]], 32), M.satin(0xf2f4f6)).add(K.zcyl(.0045, .0045, .0105, 16), M.metal(0xc9a24a, .3)); for (let i = 0; i < 5; i++) w.add(K.zcyl(.0016, .0016, .0088, 8), dk, [Math.cos(i * 1.257) * .0088, Math.sin(i * 1.257) * .0088, 0]); return w; });
    for (const x of [-.05, .05]) for (const s of [1, -1]) { const o = q.build(new T.Group()); o.position.set(x, .014, s * .036); g.add(o); wh.push(o); }
    return { g, roll: d => wh.forEach(o => { o.rotation.z = -d / .014; }) };
  };
  const gate = color => {
    const g = new T.Group(), b = new K.Batch(), m = M.satin(0x20344c); for (const s of [1, -1]) b.add(K.rbox(.02, .19, .012, .003), m, [0, .065, s * .074]).add(K.rbox(.032, .03, .02, .005), M.dark(), [0, .092, s * .068]).add(K.zcyl(.006, .006, .012, 14), M.glow(s > 0 ? 0xff2430 : 0x402020, 1), [0, .092, s * .056]).add(K.rbox(.036, .018, .03, .003), m, [0, -.008, s * .068]).add(K.zcyl(.009, .009, .014, 16), M.metal(0xc9a24a, .3), [0, -.008, s * .09]);
    b.add(K.rbox(.032, .02, .16, .005), M.paint(color), [0, .165, 0]).add(K.tube([[0, .165, -.08], [0, .12, -.13], [.02, -.02, -.17], [.05, -.1, -.24]], .0032, 24, 6), M.rubber()); b.build(g);
    const bm = K.mesh(K.cyl(.0014, .0014, 1, 8).rotateX(Math.PI / 2), M.glow(0xff2430, 2), [0, .092, 0], null, false); g.add(bm); return { g, block: on => { bm.scale.z = on ? .056 : .112; bm.position.z = on ? .028 : 0; } };
  };
  const timer = () => {
    const g = new T.Group(), b = new K.Batch(), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 768; c.height = 400; const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.anisotropy = 8;
    b.add(K.rbox(.52, .3, .13, .016, 3), M.satin(0xe9edf2), [0, .16, 0]).add(K.rbox(.49, .262, .01, .006), M.dark(), [0, .163, .063]); for (const s of [-.2, .2]) b.add(K.cyl(.014, .016, .012, 16), M.dark(), [s, .004, .03]); b.add(K.tube([[-.13, .3, -.02], [-.1, .345, -.02], [.1, .345, -.02], [.13, .3, -.02]], .007, 24, 10, false, .5), M.metal()); b.build(g);
    g.add(K.mesh(new T.PlaneGeometry(.47, .245), new T.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: tx, roughness: .5 }), [0, .163, .0688], null, false)); let last = '';
    return { g, set: q => { const k = q.join(); if (k === last) return; last = k; x.fillStyle = '#06131f'; x.fillRect(0, 0, 768, 400); x.textBaseline = 'middle'; [['Gate 1  u', '#5ee08f'], ['Gate 2  v', '#7db8ff'], ['Time  t', '#ffc20e']].forEach(([n, col], i) => { const y = 74 + i * 128; x.fillStyle = '#c6d3e0'; x.font = '600 52px system-ui,sans-serif'; x.textAlign = 'left'; x.fillText(n, 30, y); x.fillStyle = col; x.font = '700 72px ui-monospace,Menlo,Consolas,monospace'; x.textAlign = 'right'; x.fillText(q[i], 744, y); }); tx.needsUpdate = true; } };
  };
  /* Lab jack: the crossed arms have a fixed length, so they swing as the height changes. */
  const jack = () => {
    const g = new T.Group(), b = new K.Batch(), al = M.metal(0xb9c0c6, .3), t = new T.Group(), tb = new K.Batch(), arms = [], A = .24; b.add(K.rbox(.26, .012, .17, .003), M.paint(0x1f5fa8), [0, .006, 0]).build(g); tb.add(K.rbox(.26, .012, .17, .003), M.paint(0x1f5fa8), [0, -.006, 0]).build(t); g.add(t);
    for (const z of [1, -1]) for (const d of [1, -1]) { const a = new T.Group(), q = new K.Batch(); q.add(K.rbox(A, .014, .005, .002), al, [0, 0, 0]); for (const e of [-1, 0, 1]) q.add(K.zcyl(.006, .006, .012, 14), M.metal(0xc9a24a, .3), [e * A / 2, 0, 0]); q.build(a); a.position.z = z * .068 + d * .003; g.add(a); arms.push([a, d]); }
    const sc = new T.Group(), sb = new K.Batch(); sb.add(K.cyl(.005, .005, .3, 12).rotateZ(Math.PI / 2), al, [-.03, 0, 0]).add(K.xlathe([[0, 0], [.024, 0], [.026, .008], [.024, .026], [0, .026]], 20), M.dark(), [-.2, 0, 0]).build(sc); g.add(sc);
    return { g, set: h => { t.position.y = h; const q = h - .03, an = Math.asin(q / A); for (const [a, d] of arms) { a.position.y = .015 + q / 2; a.rotation.z = d * an; } sc.position.y = .015 + q / 2; } };
  };
  LAB.tabs.push({
    nav: 'Measure', title: 'Measure an acceleration', table: true, tableTitle: 'Trial record', startLabel: 'Release cart', hold: 3.5,
    explain: 'A cart rolls down a ramp and speeds up. Each light gate measures the velocity of the card as it passes. The timer measures the time between the two gates.',
    params: [
      { key: 'g', type: 'range', label: 'Angle of the ramp', min: 2, max: 8, step: 1, dec: 0, unit: '°', def: 5, physical: true, fmt: v => v + '°' },
      { key: 'd', type: 'range', label: 'Distance between the gates', min: .4, max: 1, step: .1, dec: 1, unit: 'm', def: .8, physical: true },
      { key: 'time', type: 'time', label: 'Step through the trial', min: 0, max: 3, step: .01, dec: 2, unit: 's' }
    ],
    reads: [{ k: 'u', label: 'Gate 1 velocity, u', c: 'cyan' }, { k: 'v', label: 'Gate 2 velocity, v', c: 'cyan' }, { k: 't', label: 'Time between gates, t' }, { k: 'a', label: 'Acceleration', c: 'amber' }],
    steps: ['Choose an angle and press Release cart.', 'Read u, v and t on the timer. Work out (v − u) ÷ t.', 'Move gate 2 and repeat. Does the acceleration change?', 'Now make the ramp steeper. What changes?'],
    remember: ['To find an acceleration, measure two velocities and the time between them.', 'Moving gate 2 changes v and t, but not the acceleration.', 'A steeper ramp gives a greater acceleration.'],
    auto: [
      { set: { g: 5, d: .8 }, say: 'Two velocities and one time give the acceleration.' },
      { set: { g: 5, d: .4 }, say: 'Gates closer together: v and t change, the acceleration does not.' },
      { set: { g: 8, d: .8 }, say: 'A steeper ramp: the velocity changes more quickly.' }
    ],
    note: 'Ideal ramp: no friction. Shown at half speed.',
    build() {
      const { scene, root } = LAB.engine.stage(2.9), b = new K.Batch(), tk = new T.Group(), tb = new K.Batch();
      b.add(K.rbox(2.4, .05, .95, .012), M.wood(), [0, -.025, 0]).add(K.rbox(2.34, .08, .89, .01), M.satin(0x0a3058), [0, -.09, 0]).add(K.box(2.2, .004, .003), M.glow(0xffc20e, .9), [0, -.075, .446], [0, 0, 0], [1, 1, 1], true);
      b.add(K.rbox(.05, .03, .16, .006), M.satin(0x20344c), [PX - .02, .015, 0]); for (const s of [1, -1]) b.add(K.rbox(.024, .066, .01, .003), M.satin(0x20344c), [PX - .02, .045, s * .066]).add(K.cyl(.012, .012, .014, 20), M.rubber(), [PX - .02, .004, s * .07]); b.add(K.zcyl(.007, .007, .16, 16), M.metal(0xc9a24a, .3), [PX - .02, PY - .018, 0]);
      // notebook and pencil
      b.add(K.rbox(.24, .012, .17, .003), M.satin(0x1f5fa8), [.76, .007, .3], [0, -.18, 0]).add(K.box(.225, .004, .158), M.satin(0xf7f9fc), [.762, .015, .3], [0, -.18, 0]).add(K.cyl(.0045, .0045, .15, 6).rotateZ(Math.PI / 2), M.satin(0xffc20e), [.76, .022, .31], [0, .35, 0]).add(K.xlathe([[.0045, 0], [0, .016]], 6), M.wood(), [.83, .022, .2845], [0, .35, 0]); b.build(root);
      rig(tb); tb.build(tk); const rt = K.canvasTex(4096, 72, (g, w, h) => { g.fillStyle = '#ffe9ae'; g.fillRect(0, 0, w, h); g.fillStyle = '#182c46'; g.font = '700 34px system-ui,sans-serif'; g.textAlign = 'center'; const px = w / LT; for (let i = 0; i <= 160; i++) { const x = (i / 100 + .2) * px; if (x > w) break; const k = i % 10 === 0 ? 30 : i % 5 ? 12 : 20; g.fillRect(x - 1.5, 0, i % 10 ? 2 : 4, k); if (i % 10 === 0) g.fillText((i / 100).toFixed(1), x, 64); } });
      tk.add(K.mesh(new T.PlaneGeometry(LT, .03).rotateX(-.5), new T.MeshStandardMaterial({ map: rt, color: 0xb0b0b0, roughness: .5 }), [-LT / 2 + .02, -.024, .064], null, false)); tk.position.set(PX, PY, 0); root.add(tk);
      const cart = LAB.cart(), g1 = gate(0x2e9e5b), g2 = gate(0x1f74d6), jk = jack(), tm = timer(), span = K.dim(K.PATH || 0x63758b, .0028, .026); g1.g.position.x = G1; span.position.set(0, .012, .1); tk.add(cart.g, g1.g, g2.g, span); jk.g.position.x = PX + JX; tm.g.position.set(.06, .036, .37); tm.g.scale.setScalar(.82); tm.g.rotation.x = -.92; root.add(jk.g, tm.g);
      const s = LAB.timed({
        scene, root, tmax: 2, fine: .1, log: [], logged: false, rate: () => .5, cam: { target: [0, .16, 0], dir: [.05, .5, 1], w: 2.5, h: 1.12, min: .2, max: 1.35, floor: -.05, wNarrow: 2.1 },
        A: () => 9.8 * Math.sin(s.P.g * Math.PI / 180), when: x => Math.sqrt(2 * Math.max(0, x - XF) / s.A()),
        reset() {
          const G2 = G1 + s.P.d, f = s.when; s.tm = [f(G1), f(G1 + W), f(G2), f(G2 + W)]; s.u = W / (s.tm[1] - s.tm[0]); s.v = W / (s.tm[3] - s.tm[2]); s.m1 = (s.tm[0] + s.tm[1]) / 2; s.m2 = (s.tm[2] + s.tm[3]) / 2; // a gate velocity belongs to the middle of the time the beam was cut
          s.tmax = f(STOP); s.logged = false; s.restart(); g2.g.position.x = G2; span.set(G1, G2); const th = s.P.g * Math.PI / 180; tk.rotation.z = -th; jk.set(PY - .036 - JX * Math.sin(th) - .002);
        },
        clear() { s.log = []; }, manual() { s.log = []; }, x: () => s.A() * s.t * s.t / 2, gate: i => s.t >= s.tm[i] - 1e-9,
        sync() { const d = s.x(), f = XF + d; cart.g.position.x = f - W / 2 + .006; cart.roll(d); g1.block(s.gate(0) && !s.gate(1)); g2.block(s.gate(2) && !s.gate(3)); const t = !s.gate(1) ? '-.---' : F(s.gate(3) ? s.m2 - s.m1 : Math.max(0, s.t - s.m1), 3); tm.set([s.gate(1) ? F(s.u, 3) : '-.---', s.gate(3) ? F(s.v, 3) : '-.---', t]); },
        clock: () => !s.t ? 'ready' : !s.gate(0) ? 'before gate 1' : !s.gate(3) ? 'timer running' : 'measured',
        read() {
          const e = s.gate(3), o = s.gate(1), t = s.m2 - s.m1, a = (s.v - s.u) / t, A = F(a, 2) + ' m/s²';
          return { r: { u: o ? F(s.u, 3) + ' m/s' : '…', v: e ? F(s.v, 3) + ' m/s' : '…', t: e ? F(t, 3) + ' s' : '…', a: e ? A : '…' },
            verdict: !s.t ? ['info', 'Ready', 'The cart is held at rest at the top of the ramp.'] : !o ? ['info', 'Moving to gate 1', 'The card cuts the beam. Gate 1 measures u.'] : !e ? ['info', 'Timing', 'The cart is speeding up on its way through gate 2.'] : ['info', `(${F(s.v, 3)} − ${F(s.u, 3)}) ÷ ${F(t, 3)} = ${A}`, 'The change in velocity divided by the time between the gates.'],
            table: { head: ['Ramp', 'Gates', 'v − u', 'Time', { t: 'a (m/s²)', c: 'amber' }], rows: s.log.length ? s.log : [['No trials yet', '', '', '', '']] } };
        }
      }, () => { if (s.gate(3) && !s.logged) { s.logged = true; const t = s.m2 - s.m1, r = [s.P.g + '°', F(s.P.d) + ' m', F(s.v - s.u, 2) + ' m/s', F(t, 2) + ' s', F((s.v - s.u) / t, 2)], k = r.join(); s.log = s.log.filter(q => q.join() !== k); s.log.unshift(r); s.log.length = Math.min(6, s.log.length); } });
      const lp = (v, x, y, z = 0) => tk.localToWorld(v.set(x, y, z));
      s.labels = [{ text: 'Cart', at: v => lp(v, cart.g.position.x, .125), lift: 10, pr: 2 }, { text: 'Gate 1', at: v => lp(v, G1, .175), pr: 3 }, { text: 'Gate 2', at: v => lp(v, G1 + s.P.d, .175), pr: 3 }, { cls: 'amber', text: () => 'Ramp ' + s.P.g + '°', at: v => v.set(PX - .3, .02, .1), lift: -26, pr: 4 }, { text: 'Lab jack', at: v => v.set(PX + JX, .02, .1), lift: -30, pr: 1 }];
      return s;
    }
  });
})();

/* ===== tabs/4-uniform ===== */
/* Tab 4: two rockets. A keeps a steady acceleration. B burns fuel at a steady rate and gets lighter, so its acceleration grows. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, SC = 1 / 75, TM = 10, G = 9.8, C = 13.938, XR = 3.9, Y0 = .74, KB = { low: .02, mid: .04, high: .05 };
  LAB.tabs.push({
    nav: 'Uniform or not', title: 'Uniform and non-uniform', table: true, tableTitle: 'Change in velocity every 2 s', hold: 4, startLabel: 'Launch both',
    explain: 'With uniform acceleration, velocity changes by equal amounts in equal times. Rocket A does this. Rocket B gets lighter as it burns fuel, so its acceleration keeps growing.',
    params: [
      { key: 'a', type: 'range', label: 'Rocket A: steady acceleration', min: 4, max: 9, step: 1, dec: 0, unit: 'm/s²', def: 8, physical: true },
      { key: 'b', type: 'choice', label: 'Rocket B: fuel burned per second', def: 'mid', physical: true, options: [{ v: 'low', label: 'Low' }, { v: 'mid', label: 'Medium' }, { v: 'high', label: 'High' }] },
      { key: 'time', type: 'time', label: 'Clock (drag to scrub)', min: 0, max: 10, step: .05, dec: 1, unit: 's' }
    ],
    reads: [{ k: 'va', label: 'A: velocity' }, { k: 'vb', label: 'B: velocity' }, { k: 'aa', label: 'A: acceleration now', c: 'amber' }, { k: 'ab', label: 'B: acceleration now', c: 'amber' }],
    steps: ['Press Launch both. Compare the two red acceleration arrows.', 'Read the table. Which rocket gains the same velocity in every 2 s?', 'Set A to 8 m/s² and B to Medium. Compare the velocities at 5 s and at 10 s.', 'Change the fuel burned by B. How does its acceleration change?'],
    remember: ['Uniform acceleration: equal changes in velocity in equal times.', 'Non-uniform acceleration: unequal changes in equal times.', '(v − u) ÷ t gives the average acceleration over the whole time.'],
    auto: [
      { set: { a: 8, b: 'mid' }, say: 'Both reach 80 m/s at 10 s, but only A gains velocity evenly.' },
      { set: { a: 5, b: 'high' }, say: 'B starts gently, then its acceleration grows quickly.' }
    ],
    note: 'Simplified: no air resistance. Rockets are drawn larger than the height scale.',
    build() {
      const { scene, root } = LAB.engine.stage(23), b = new K.Batch(), rk = [], N = 230;
      K.base(b, 17.4, -4, 4, -.06, 1.4); b.add(K.rbox(17.1, .1, 7.7, .03), M.grass(), [0, -.05, 0]).add(K.rbox(2.6, .06, 7.7, .02), M.asphalt(), [0, .01, 0]); b.build(root);
      const mast = K.canvasTex(256, 2048, (g, w, h) => { g.fillStyle = '#0a3058'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '700 76px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let m = 0; m <= 475; m += 25) { const y = h - 60 - m / 500 * (h - 60), k = m % 100 === 0 ? 46 : 24; g.fillRect(0, y - 3, k, 6); g.fillRect(w - k, y - 3, k, 6); if (m % 100 === 0) g.fillText(m, w / 2, y); } }), mh = 500 * SC * 2048 / 1988, my = Y0 - 60 / 2048 * mh; // 0 m is the launch position of the engines
      root.add(K.mesh(K.rbox(.72, mh, .14, .03), M.satin(0x20344c), [0, my + mh / 2, 0]), K.mesh(new T.PlaneGeometry(.66, mh - .02), new T.MeshStandardMaterial({ map: mast, color: 0xb8b8b8, emissive: 0xffffff, emissiveMap: mast, emissiveIntensity: .15, roughness: .7 }), [0, my + mh / 2, .078], null, false), K.mesh(K.rbox(1.3, .7, .9, .05), M.concrete(), [0, .3, 0]));
      const rnd = K.rng(11), R = []; for (let i = 0; i < N; i++) R.push([rnd(), rnd(), rnd(), rnd()]);
      [[-1, K.VEL], [1, 0xe8590c]].forEach(([sd, col], i) => {
        const pad = LAB.launchPad(sd), r = LAB.rocket(col), fl = LAB.flame(), sm = LAB.smoke(N), aa = K.arrow(K.ACC, .075), va = K.arrow(K.VEL, .075), ag = new T.Group(), vg = new T.Group(), dots = []; pad.g.position.x = r.position.x = sd * XR; r.rotation.y = -.35; fl.position.set(0, .1, 0); r.add(fl);
        ag.add(aa); vg.add(va); ag.rotation.z = vg.rotation.z = Math.PI / 2; ag.position.x = sd * (XR - 1.15); vg.position.x = sd * (XR - 1.55); for (const q of [aa, va]) q.traverse(m => { if (m.isMesh) { m.material.transparent = true; m.renderOrder = 3; } }); root.add(pad.g, r, sm, ag, vg);
        for (let k = 0; k <= TM; k++) { const d = K.mesh(new T.SphereGeometry(.09, 20, 14), M.glow(col, .8), [sd * .5, 0, .06], null, false); root.add(d); dots.push(d); } rk.push({ sd, pad, r, fl, sm, aa, va, ag, vg, dots });
      });
      const s = LAB.timed({
        scene, root, tmax: TM, cam: { target: [0, 5.75, 0], dir: [.04, .16, 1], w: 16.6, h: 12.7, min: .3, max: 1.25, floor: .5, wNarrow: 13.6, maxPolar: 1.54 },
        reset() { s.tmax = TM; s.restart(); },
        q(i, t = s.t) { if (!i) { const a = s.P.a; return { a, v: a * t, h: a * t * t / 2, th: (a + G) * (1 - .04 * t) }; } const k = KB[s.P.b], m = 1 - k * t, l = Math.log(m); return { a: C / m - G, v: -C / k * l - G * t, h: C / k * (t + m * l / k) - G * t * t / 2, th: C }; }, // B: constant thrust, falling mass
        sync() {
          rk.forEach((o, i) => {
            const q = s.q(i), y = Y0 + q.h * SC, on = s.t > 0 && !s.done; o.r.position.y = y; o.pad.swing(s.t / .9); o.fl.set(s.t > 0, Math.min(q.th * .115, y - .3), s.t); const A = s.t > 0 ? q.a : 0; o.ag.position.y = o.vg.position.y = y + .5; o.aa.setLen(A * .2); o.va.setLen(q.v * .045);
            o.dots.forEach((d, k) => { d.visible = k <= s.t + 1e-6; d.position.y = Y0 + s.q(i, k).h * SC; });
            for (let k = 0; k < N; k++) {
              const t0 = k / N * TM, age = s.t - t0, w = R[(k * 7 + i * 31) % N], y0 = Y0 + s.q(i, t0).h * SC, low = y0 < 2.6, life = low ? 4.2 : 1.7, u = age / life; if (u < 0 || u >= 1) { o.sm.puff(k, 0, -50, 0, 0, 0, 0); continue; }
              const an = w[0] * 6.283, rad = low ? (.75 + 2.2 * (1 - Math.exp(-age * 1.3))) * (.6 + w[1] * .5) : (.08 + age * .3) * w[1], yy = low ? .4 + w[2] * .25 + age * .16 * (1 + w[3]) : y0 - .9 - w[2] * 1.1 - age * .35;
              o.sm.puff(k, o.sd * XR + Math.cos(an) * rad, yy, Math.sin(an) * rad * .8, (low ? .5 + 1.2 * Math.sqrt(u) : .4 + 1.0 * Math.sqrt(u)) * (.75 + w[3] * .5), (low ? .4 : .34) * Math.pow(1 - u, 1.3) * Math.min(1, age * 6), Math.max(0, 1 - age * 2.2) * .8);
            } o.sm.done();
          });
        },
        clock: () => 't = ' + F(s.t) + ' s',
        read() {
          const p = s.q(0), q = s.q(1), on = s.t > 0, rw = [], ch = (i, t) => LAB.sg(s.q(i, t).v - s.q(i, t - 2).v) + ' m/s'; for (let t = 2; t <= TM; t += 2) rw.push(t <= s.t + 1e-6 ? [`${t - 2} to ${t} s`, ch(0, t), ch(1, t)] : [`${t - 2} to ${t} s`, '…', '…']);
          return { r: { va: F(p.v) + ' m/s', vb: F(q.v) + ' m/s', aa: on ? F(p.a) + ' m/s²' : '0.0 m/s²', ab: on ? F(q.a) + ' m/s²' : '0.0 m/s²' },
            verdict: !on ? ['info', 'Ready for launch', 'Both rockets are at rest.'] : s.done ? ['info', 'A: uniform · B: non-uniform', `Average acceleration over 10 s: A ${F(p.v / TM)} m/s², B ${F(q.v / TM)} m/s². For B, the acceleration at one moment can be quite different from the average.`] : ['info', q.a < p.a ? 'B gains velocity more slowly than A' : 'B gains velocity more quickly than A', 'A reduces its engine power as it gets lighter, to keep its acceleration steady. B keeps full power.'],
            table: { head: ['Time', { t: 'Rocket A' }, { t: 'Rocket B' }], rows: rw } };
        }
      });
      s.labels = rk.map((o, i) => ({ text: () => 'AB'[i] + ': ' + F(s.q(i).v) + ' m/s', at: v => v.set(o.sd * XR, o.r.position.y + 5.2, 0), lift: 4, pr: 3 })).concat(rk.map((o, i) => ({ cls: 'amber', text: () => s.t > 0 ? F(s.q(i).a) + ' m/s²' : '', at: v => v.set(o.sd * (XR - 1.15), o.ag.position.y + s.q(i).a * .2, 0), lift: 4, pr: 2 })), [{ text: 'Height (m)', at: v => v.set(0, my + mh, 0), lift: 4, pr: 1 }]);
      return s;
    }
  });
})();

/* ===== tabs/5-direction ===== */
/* Tab 5: any mix of positive and negative velocity and acceleration on a straight guideway. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, E = 7, TM = 8, Y = 1.0;
  LAB.tabs.push({
    nav: 'Direction', title: 'Signs and direction', table: true, tableTitle: 'What the signs tell you', hold: 3,
    explain: 'On a straight track, call one direction positive. Here it is to the right. Velocity and acceleration can each be positive or negative. Together, their signs tell you if the pod speeds up or slows down.',
    params: [
      { key: 'u', type: 'range', label: 'Initial velocity', min: -4, max: 4, step: 1, dec: 0, unit: 'm/s', def: 4, physical: true, fmt: v => LAB.sg(v, 0) + ' m/s' },
      { key: 'a', type: 'range', label: 'Acceleration', min: -1.5, max: 1.5, step: .5, dec: 1, unit: 'm/s²', def: -1, physical: true, fmt: v => LAB.sg(v) + ' m/s²' },
      { key: 'time', type: 'time', label: 'Clock (drag to scrub)', min: 0, max: 8, step: .05, dec: 1, unit: 's' }
    ],
    reads: [{ k: 'v', label: 'Velocity now', c: 'cyan' }, { k: 'a', label: 'Acceleration', c: 'amber' }, { k: 's', label: 'Speed now' }, { k: 'd', label: 'Moving' }],
    steps: ['Give velocity and acceleration the same sign. Watch the speed.', 'Now give them opposite signs. What happens first, and what happens later?', 'Find a case where the acceleration is negative but the pod speeds up.', 'Drag the clock to the turning point. Is the acceleration zero there?'],
    remember: ['Same signs: speeding up. Opposite signs: slowing down.', 'A negative acceleration does not always mean slowing down.', 'At the turning point the velocity is zero, but the acceleration is not.'],
    auto: [
      { set: { u: 4, a: -1 }, say: 'Slows down, stops for a moment, then speeds up to the left.' },
      { set: { u: -1, a: -1 }, say: 'Negative acceleration, but the pod speeds up: both signs are negative.' },
      { set: { u: 1, a: 1 }, say: 'Both positive: the pod speeds up to the right.' },
      { set: { u: 2, a: 0 }, say: 'Zero acceleration: the velocity stays the same.' }
    ],
    note: 'The dots mark the position of the pod every second.',
    build() {
      const { scene, root } = LAB.engine.stage(26), b = new K.Batch(), L = 19.2; K.base(b, 20.4, -5.6, 3.6, -.06, 1.5);
      b.add(K.rbox(20, .1, 4.4, .03), M.grass(), [0, -.05, -3.2]).add(K.rbox(20, .1, 4.4, .03), M.concrete(0xaab0b4), [0, -.05, 1.25]).add(K.rbox(20, .14, .14, .02), M.concrete(0xd0d4d6), [0, -.03, -.98]); LAB.guideway(b, L, Y);
      // control building
      b.add(K.rbox(6.4, 2.3, 2, .08), M.paint(0xe3e8ed), [5.6, 1.15, -4.1]).add(K.box(5.8, .95, .05), M.glass(0x2d4a5e, .85), [5.6, 1.45, -3.09]).add(K.rbox(6.9, .16, 2.5, .06), M.satin(0x0a3058), [5.6, 2.38, -4.0]).add(K.box(6.7, .05, .03), M.glow(0x57b4ff, 1), [5.6, 2.3, -2.76], [0, 0, 0], [1, 1, 1], true); for (let i = 0; i <= 6; i++) b.add(K.box(.06, .95, .09), M.satin(0x0a3058), [2.75 + i * .95, 1.45, -3.09]); K.rod(b, M.metal(), [7.6, 2.4, -4.3], [7.6, 3.9, -4.3], .03); b.add(K.lathe([[0, 0], [.2, .03], [.42, .14], [.55, .28], [.53, .28], [.4, .16], [.18, .06], [0, .04]], 32), M.satin(0xf2f4f6), [6.6, 2.72, -4.2], [.7, 0, .5]).add(K.cyl(.05, .08, .4, 14), M.satin(0x55616d), [6.6, 2.62, -4.25]); LAB.lamp(b, -8.7, 0, -2, 1, 3.1); LAB.lamp(b, .4, 0, -2, 1, 3.1); b.build(root); root.add(LAB.trees([[-7.2, 0, -4.2, .95], [-4.4, 0, -3.8, .8], [-1.6, 0, -4.4, .95], [9.3, 0, -3.8, .8]], 9));
      const sc = K.scale(9, '#0a3058', { h: .62 }); sc.position.set(0, .01, 2.6); root.add(sc); for (const [x, c] of [[1, 1], [-1, -1]]) { const t = K.canvasTex(512, 96, g => { g.fillStyle = '#aab4bd'; g.font = '700 58px system-ui,sans-serif'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#002147'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c > 0 ? 'positive (+) →' : '← negative (−)', 256, 52); }); root.add(K.mesh(new T.PlaneGeometry(3.4, .64).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: t, color: 0xb8b8b8, roughness: .8 }), [x * 6.2, .012, 2.1], null, false)); }
      const pod = LAB.pod(), va = K.arrow(K.VEL, .1), aa = K.arrow(K.ACC, .1), dots = []; pod.position.y = Y + .1; root.add(pod, va, aa); for (let i = 0; i <= TM; i++) { const d = K.mesh(new T.SphereGeometry(.13, 24, 16), M.glow(0xffb300, .75), [0, .14, 1.35], null, false); root.add(d); dots.push(d); }
      const s = LAB.timed({
        scene, root, cam: { target: [0, 1.45, -.3], dir: [0, .42, 1], w: 20.4, h: 8.6, min: .24, max: 1.3, floor: 0, wNarrow: 18.6 }, tmax: 8,
        x: (t = s.t) => s.x0 + s.P.u * t + s.P.a * t * t / 2, v: (t = s.t) => s.P.u + s.P.a * t,
        reset() { const { u, a } = s.P, q = Math.sign(u || a); s.x0 = -E * q; let t = 0; while (t < TM && Math.abs(s.x(t + .01)) <= E + 1e-6) t += .01; if (t < TM - .005) { let lo = t, hi = t + .01; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (Math.abs(s.x(m)) <= E) lo = m; else hi = m; } t = lo; } s.edge = t < TM - .005; s.tmax = s.edge ? t : TM; s.restart(); },
        sync() { const x = s.x(), v = s.v(); pod.position.x = x; va.position.set(x, 3.0, 0); aa.position.set(x, 3.42, 0); va.setLen(v * .62); aa.setLen(s.P.a * 1.5); dots.forEach((d, i) => { d.visible = i <= s.t + 1e-6 && i <= s.tmax; d.position.x = s.x(i); d.position.z = 1.35 + (s.P.u * s.P.a < 0 && i > -s.P.u / s.P.a ? .3 : 0); }); }, // the way back gets its own row
        clock: () => 't = ' + F(s.t) + ' s',
        read() {
          const v = s.v(), a = s.P.a, z = Math.abs(v) < .03, k = z || !a ? -1 : v > 0 ? a > 0 ? 0 : 1 : a > 0 ? 2 : 3, row = (i, p, q, r) => [(k === i ? '● ' : '') + p, q, k === i ? r + ' now' : r];
          const vd = !a ? z ? ['rest', 'At rest', 'Velocity and acceleration are both zero.'] : ['rest', 'Constant velocity', 'The acceleration is zero, so the velocity does not change.'] : z ? ['info', 'Velocity is zero for a moment', `The acceleration is still ${LAB.sg(a)} m/s², so the velocity is changing.`] : v * a > 0 ? ['info', 'Speeding up', 'Velocity and acceleration point in the same direction.'] : ['info', 'Slowing down', 'Velocity and acceleration point in opposite directions.'];
          return { r: { v: (z ? '0.0' : LAB.sg(v)) + ' m/s', a: LAB.sg(a) + ' m/s²', s: F(z ? 0 : Math.abs(v)) + ' m/s', d: z ? 'not moving' : v > 0 ? 'to the right' : 'to the left' }, verdict: vd, table: { head: [{ t: 'Velocity', c: 'cyan' }, { t: 'Acceleration', c: 'amber' }, 'Speed'], rows: [row(0, 'positive', 'positive', 'increases'), row(1, 'positive', 'negative', 'decreases'), row(2, 'negative', 'positive', 'decreases'), row(3, 'negative', 'negative', 'increases')] } };
        }
      });
      s.labels = [{ cls: 'cyan', text: () => Math.abs(s.v()) < .03 ? 'v = 0' : 'v = ' + LAB.sg(s.v()) + ' m/s', at: v => v.set(pod.position.x + s.v() * .62 + Math.sign(s.v()) * 1.1, 3.0, 0), lift: -10, pr: 3 }, { cls: 'amber', text: () => s.P.a ? 'a = ' + LAB.sg(s.P.a) + ' m/s²' : 'a = 0', at: v => v.set(pod.position.x + s.P.a * .75, 3.5, 0), lift: 8, pr: 4 }];
      return s;
    }
  });
})();

/* ===== tabs/6-challenge ===== */
/* Tab 6: choose the acceleration that brings the jet to the target velocity on time. The answer is judged from the run. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, HALF = 29, XA = -17, VS = .46;
  /* u, v: velocities in m/s. T: clock time at the target. w: seconds before the change begins. */
  const MIS = {
    1: { n: 'Take-off run', u: 0, v: 75, T: 30, w: 0, q: 'From rest, reach the take-off velocity of 75 m/s at 30 s.' },
    2: { n: 'Landing', u: 70, v: 10, T: 20, w: 0, q: 'The jet has just landed at 70 m/s. Slow it to 10 m/s at 20 s.' },
    3: { n: 'Rolling start', u: 5, v: 20, T: 10, w: 0, q: 'The jet already moves at 5 m/s. Reach 20 m/s at 10 s.' },
    4: { n: 'Wait for clearance', u: 0, v: 60, T: 25, w: 5, q: 'The jet waits at rest for 5 s. Reach 60 m/s when the clock shows 25 s.' },
    5: { n: 'Steady taxi', u: 15, v: 15, T: 10, w: 0, q: 'The jet moves at 15 m/s. Keep it at exactly 15 m/s until 10 s.' }
  };
  const got = new Set();
  LAB.tabs.push({
    nav: 'Challenge', title: 'Runway missions', startLabel: 'Run mission', pips: 5, hold: 3,
    explain: 'Choose the acceleration of the jet, so that the blue velocity arrow is exactly as long as the green target arrow when the time is up.',
    params: [
      { key: 'm', type: 'choice', label: 'Mission', def: 1, physical: true, options: [1, 2, 3, 4, 5].map(v => ({ v, label: String(v) })) },
      { key: 'a', type: 'range', label: 'Acceleration', min: -4, max: 4, step: .5, dec: 1, unit: 'm/s²', def: 1, physical: true, fmt: v => LAB.sg(v) + ' m/s²' },
      { key: 'go', type: 'pad', label: 'Continue', options: [{ v: 'next', label: 'Next mission' }] }
    ],
    reads: [{ k: 'v', label: 'Velocity now', c: 'cyan' }, { k: 'g', label: 'Target velocity' }, { k: 't', label: 'Clock' }, { k: 'a', label: 'Your acceleration', c: 'amber' }],
    steps: ['Read the mission in Live readings.', 'Work out a = (v − u) ÷ t. Check the sign.', 'Set the acceleration and press Run mission.', 'If you miss, use the measured velocity to correct your answer.'],
    remember: ['First find the change in velocity: final minus initial.', 'Divide by the time during which the velocity changes.', 'No change in velocity means zero acceleration.'],
    auto: [
      { set: { m: 1, a: 2.5 }, say: 'Mission 1: (75 − 0) ÷ 30 = 2.5 m/s².' }, { set: { m: 2, a: -3 }, say: 'Mission 2: (10 − 70) ÷ 20 = −3.0 m/s².' }, { set: { m: 3, a: 2 }, say: 'A miss: (20 − 5) ÷ 10 = 1.5 m/s² is needed, not 2.0 m/s².' }, { set: { m: 4, a: 3 }, say: 'Mission 4: only 20 s are left, so 60 ÷ 20 = 3.0 m/s².' }, { set: { m: 5, a: 0 }, say: 'Mission 5: the velocity must not change, so a = 0.' }
    ],
    note: 'The view travels with the jet. Playback is 3 times faster. The acceleration is kept steady.',
    build() {
      const { scene, root } = LAB.engine.stage(64), b = new K.Batch(), rl = LAB.roller(root, HALF), L = HALF * 2; K.base(b, L, -30, 20.5, -.1, 4.5); b.build(root);
      const rw = K.strip(L, 36, 50, 2048, 1474, (g, w, h) => { const Y = z => (z + 18) / 36 * h, m = w / 50; g.fillStyle = '#565b61'; g.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.035)`; g.fillRect(i * w / 10, 0, w / 10, h); } K.noise(g, w, h, 60000, 2, .12); g.fillStyle = 'rgba(15,17,19,.3)'; for (const z of [-3.3, 3.3]) g.fillRect(0, Y(z - .9), w, 1.8 * h / 36); g.fillStyle = '#eef1f3'; g.fillRect(0, Y(-.4), 30 * m, .8 * h / 36); for (const z of [-16.4, 15.7]) g.fillRect(0, Y(z), w, .7 * h / 36); });
      rw.position.y = 0; root.add(rw); rl.tex(rw.tex, 50);
      for (const [z, D] of [[-23.95, 11.9], [19.2, 2.4]]) { const q = K.strip(L, D, 60, 2048, z < 0 ? 420 : 84, (g, w, h) => { g.fillStyle = '#5b8745'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, 0, w / 2, h); K.noise(g, w, h, z < 0 ? 40000 : 9000, 6, .18); }); q.position.set(0, .01, z); root.add(q); rl.tex(q.tex, 60); }
      rl.tile(() => { const g = new T.Group(), q = new K.Batch(); for (let x = -22.5; x < 30; x += 15) for (const z of [-17.2, 17.3]) q.add(K.lathe([[0, 0], [.34, 0], [.3, .12], [.12, .2], [.12, .4], [0, .4]], 16), M.satin(0xffc20e), [x, 0, z]).add(new T.SphereGeometry(.2, 14, 10), M.glow(0xfff1d0, 2.4), [x, .5, z]); return q.build(g); }, 60);
      const tw = rl.add(LAB.tower(), 12, 240); tw.position.z = -24; tw.scale.setScalar(.72); [[70, 0], [95, 0], [190, 0]].forEach(([x]) => { const h = rl.add(LAB.hangar(), x, 240); h.position.z = -25; h.scale.setScalar(.8); });
      for (const x of [-22, 40, 130, 160]) { const t = LAB.trees([[-8, 0, -26, 1.7], [-2, 0, -24, 1.5], [5, 0, -26.5, 1.8], [11, 0, -24.5, 1.5]], 9); t.userData.r = 15; rl.add(t, x, 240); }
      const ws = new T.Group(), wb = new K.Batch(); wb.add(K.cyl(.08, .1, 5, 14), M.satin(0xf2f4f6), [0, 2.5, -19.5]); for (let i = 0; i < 5; i++) wb.add(K.xlathe([[.62 - i * .09, -i * .75], [.62 - (i + 1) * .09, -(i + 1) * .75], [.6 - (i + 1) * .09, -(i + 1) * .75], [.6 - i * .09, -i * .75]], 24), M.satin(i % 2 ? 0xffffff : 0xe8590c), [0, 5, -19.5], [0, 0, .12]); wb.build(ws); ws.userData.r = 5; rl.add(ws, -8, 240); // the wind blows against the direction of take-off
      const jet = LAB.jet(), va = K.arrow(K.VEL, .34), ta = K.arrow(0x2e9e5b, .34), aa = K.arrow(K.ACC, .34); va.position.set(XA, 13.0, 0); ta.position.set(XA, 14.7, 0); aa.position.set(4, 9.6, 0); root.add(jet.g, va, ta, aa); const goal = K.mesh(K.box(.16, 3.4, .16), M.glow(0x2e9e5b, .8), [0, 13.8, 0], null, false); root.add(goal);
      const s = LAB.timed({
        scene, root, res: null, passed: () => got, rate: () => 3, cam: { target: [0, 4.4, -2], dir: [0, .47, 1], w: 60, h: 31, min: .25, max: 1.25, floor: .5, wNarrow: 48 }, mis: () => MIS[s.P.m],
        go(t = s.t) { const m = s.mis(), a = s.P.a, k = Math.max(0, t - m.w), z = a < 0 ? m.u / -a : 1e9, q = Math.min(k, z); return { v: k >= z ? 0 : m.u + a * k, d: m.u * Math.min(t, m.w) + m.u * q + a * q * q / 2, on: t >= m.w && k < z, stop: k >= z && a < 0 }; }, // brakes cannot push the jet backwards
        reset() { s.res = null; s.tmax = s.mis().T; s.restart(); ta.setLen(s.mis().v * VS); goal.position.x = XA + s.mis().v * VS; },
        manual() { s.P.a = -.5; s.reset(); }, // do not hand over the demonstrated answer
        action() { s.P.m = s.P.m % 5 + 1; s.reset(); return 'stop'; },
        sync() { const g = s.go(); rl.set(g.d); jet.pose(g.d, s.t, s.P.a < 0 && g.on && s.t > 0 ? K.clamp(s.t / 1.2, 0, 1) : 0); va.setLen(g.v * VS); aa.setLen(g.on ? s.P.a * 3.6 : 0); },
        clock: () => 'clock ' + F(s.t) + ' s',
        read() {
          const g = s.go(), m = s.mis(), n = m.T - m.w, calc = `(${m.v} − ${m.u}) ÷ ${n} = ${F((m.v - m.u) / n)} m/s²`;
          return { r: { v: F(g.v) + ' m/s', g: m.v + ' m/s at ' + m.T + ' s', t: F(s.t) + ' s', a: LAB.sg(s.P.a) + ' m/s²' }, verdict: s.res === null ? ['info', `Mission ${s.P.m}: ${m.n}`, m.q] : s.res ? ['rest', `Mission ${s.P.m} complete`, `${calc}.${m.w ? ' The 5 s of waiting do not count.' : ''}`] : ['info', 'Not yet', `At ${m.T} s the velocity is ${F(g.v)} m/s, but the target is ${m.v} m/s. ${m.q}`] };
        }
      }, () => { s.res = null; if (s.done) { s.res = Math.abs(s.go().v - s.mis().v) < .02; if (s.res && LAB.app.mode === 'manual') got.add(s.P.m); } });
      s.labels = [{ text: () => 'Target ' + s.mis().v + ' m/s at ' + s.mis().T + ' s', at: v => v.set(XA + s.mis().v * VS, 15.3, 0), lift: 6, pr: 4 }, { cls: 'cyan', text: () => 'v = ' + F(s.go().v) + ' m/s', at: v => v.set(XA, 13.0, 0), lift: -10, pr: 3 }, { cls: 'amber', text: () => s.go().on && s.P.a ? 'a = ' + LAB.sg(s.P.a) + ' m/s²' : 'a = 0', at: v => v.set(4 + s.P.a * 1.8, 9.9, 0), lift: 6, pr: 2 }];
      return s;
    }
  });
})();

/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['speeding', 'slowing', 'measure', 'uniform', 'direction', 'challenge'];
  const A = LAB.app = { i: -1, tab: null, sim: null, mode: 'auto', playing: false, sc: 0, hold: 0, busy: false, cache: [] };
  let ui = {}, lastUi = 0, visible = true;

  /* ---------- panel ---------- */
  const CLS = { amber: 'ground', cyan: 'moving' };
  function card(p, title, cls) { const s = el('section', 'card' + (cls ? ' ' + cls : '')); s.append(el('h2', '', title)); p.append(s); return s; }
  function buildPanel() {
    const t = A.tab, sec = $(PAGES[A.i]), p = sec.querySelector('.panel');
    document.querySelectorAll('.lab').forEach(s => { s.hidden = s !== sec; }); sec.prepend($('stage')); // the one 3D view moves to the open page
    document.querySelectorAll('.panel').forEach(x => { x.textContent = ''; x.removeAttribute('id'); }); p.id = 'panel'; ui = { p: {}, v: {} };
    const btn = (id, label, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (id) b.id = id; b.addEventListener('click', fn); return b; };
    const c = card(p, t.title, 'ctl'); c.append(el('p', '', t.explain));
    const ac = el('div', 'action'); ac.append(btn('play', 'Start', 'primary', A.play), btn('reset', 'Reset', '', A.reset), btn('mAuto', 'Auto', '', () => setMode('auto')), btn('mManual', 'Manual', '', () => setMode('manual'))); c.append(ac);
    for (const q of t.params) {
      const r = el('div', 'control row'), id = 'p-' + q.key;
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
      const u = ui.p[q.key], v = q.type === 'time' ? s.t : s.P[q.key];
      if (u.n) { if (q.type === 'time' && s.tmax && +u.n.max !== s.tmax) u.n.max = s.tmax; if (document.activeElement !== u.n || +u.n.value !== v) u.n.value = v; const w = u.n.value + '|' + v; if (u._w !== w) { u._w = w; u.n.style.setProperty('--f', (v - q.min) / (u.n.max - q.min) * 100 + '%'); const x = q.fmt ? q.fmt(v) : LAB.fmt(v, q.dec === undefined ? 1 : q.dec) + ' ' + q.unit; set(u.o, x); u.n.setAttribute('aria-valuetext', x); } }
      if (u.bs) u.bs.forEach(b => { const p = String(b._v === v); if (b.getAttribute('aria-pressed') !== p) b.setAttribute('aria-pressed', p); });
    }
    const r = s.read(); for (const k in r.r) set(ui.v[k], r.r[k]);
    const c = 'equation ' + r.verdict[0]; if (ui.vs.className !== c) ui.vs.className = c; set(ui.vs, r.verdict[1]); set(ui.vt, r.verdict[2]);
    if (r.table) { const key = JSON.stringify(r.table); if (ui.tk !== key) { ui.tk = key; const tb = el('table'), h = el('thead'), hr = el('tr'); r.table.head.forEach(x => { const e = el('th', CLS[x.c] || '', x.t === undefined ? x : x.t); e.scope = 'col'; hr.append(e); }); h.append(hr); const b = el('tbody'); r.table.rows.forEach(w => { const tr = el('tr'); w.forEach((x, i) => { const e = el(i ? 'td' : 'th', '', x); if (!i) e.scope = 'row'; tr.append(e); }); b.append(tr); }); tb.append(h, b); ui.tw.replaceChildren(tb); } }
    if (ui.pips) { const g = s.passed(); [...ui.pips.children].forEach((e, i) => { e.className = g.has(i + 1) ? 'ok' : ''; }); ui.pips.setAttribute('aria-label', g.size + ' of ' + t.pips + ' missions completed'); }
    set($('stateText'), (A.mode === 'auto' ? 'Auto' : 'Manual') + ', ' + (A.playing ? 'running' : s.done ? 'finished' : s.t > 0 ? 'paused' : 'ready') + ' · ' + s.clock());
    set($('play'), A.playing ? 'Pause' : s.done && A.mode === 'manual' ? 'Run again' : s.t > 0 ? 'Resume' : A.mode === 'manual' && t.startLabel || 'Start');
    $('mAuto').setAttribute('aria-pressed', A.mode === 'auto'); $('mManual').setAttribute('aria-pressed', A.mode === 'manual');
    set($('caption'), A.mode === 'auto' ? t.auto[A.sc].say : '');
  }
  const refresh = () => { A.sim.sync(); E.dirty = true; syncUI(); };

  /* ---------- modes ---------- */
  function veil(fn) { if (reduced.matches || A.busy) { fn(); return; } const s = A.sim; A.busy = true; $('veil').classList.add('on'); setTimeout(() => { A.busy = false; $('veil').classList.remove('on'); if (A.sim === s) fn(); }, 260); }
  function scenario(i) { const s = A.sim; A.sc = i % A.tab.auto.length; A.hold = 0; Object.assign(s.P, A.tab.auto[A.sc].set); s.reset(); s.snap && s.snap(); refresh(); }
  function setMode(m) { if (A.mode === m) return; A.mode = m; A.hold = 0; if (m === 'auto') { A.playing = true; scenario(0); } else { A.playing = false; A.sim.manual && A.sim.manual(); } refresh(); }
  function user(q, v) { // any use of a control hands over to Manual mode
    const s = A.sim; if (A.mode === 'auto') { A.mode = 'manual'; A.playing = false; s.manual && s.manual(); }
    if (q.type === 'time') { A.playing = false; s.seek(v); } else if (q.type === 'action' || q.type === 'pad') { const r = s.action(q.key, v); if (r === 'play') A.playing = true; if (r === 'stop') A.playing = false; } else { s.P[q.key] = v; if (q.physical) { if (s.done) A.playing = false; s.reset(); } s.onParam && s.onParam(q.key); }
    refresh();
  }
  A.play = () => { const s = A.sim; if (A.playing) A.playing = false; else { if (s.done) { if (A.mode === 'auto') scenario(A.sc + 1); else s.reset(); } A.playing = true; } refresh(); };
  A.reset = () => { A.hold = 0; A.playing = false; if (A.mode === 'auto') scenario(0); else { A.sim.reset(); A.sim.clear && A.sim.clear(); } refresh(); };

  /* ---------- tabs ---------- */
  A.select = i => {
    if (i === A.i) return; A.i = i; A.tab = LAB.tabs[i];
    [...$('tabs').children].forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    let c = A.cache.find(x => x.i === i);
    if (!c) { const P = {}; A.tab.params.forEach(q => { if (q.def !== undefined) P[q.key] = q.def; }); const sim = A.tab.build(P); sim.P = P; c = { i, sim }; }
    A.cache = A.cache.filter(x => x.i !== i); A.cache.push(c); while (A.cache.length > 3) E.disposeSim(A.cache.shift().sim); // keep at most three scenes in memory
    A.sim = c.sim; A.mode = 'auto'; A.playing = !reduced.matches; buildPanel();
    const n = !!A.sim.views; $('stage').classList.toggle('split', n); $('views').textContent = ''; if (n) A.sim.views.forEach((v, k) => { const d = el('div', v.c); d.append(el('b', CLS[v.c], v.t)); d.style.top = k * 50 + '%'; d.style.height = '50%'; $('views').append(d); });
    set($('note'), A.tab.note || ''); E.setSim(A.sim); scenario(0); $('live').textContent = A.tab.title; const tb = $('tab-' + i), nv = $('tabs'); nv.scrollLeft = tb.offsetLeft - (nv.clientWidth - tb.offsetWidth) / 2;
  };

  /* ---------- loop ---------- */
  A.tick = dt => {
    const s = A.sim; if (!s) return;
    if (A.playing && !A.busy) {
      if (!s.done) { s.step(dt * (s.rate ? s.rate() : 1)); s.sync(); E.dirty = true; }
      if (s.done) { if (A.mode === 'manual') { A.playing = false; syncUI(); } else { A.hold += dt; if (A.hold > (A.tab.hold || 2.4)) veil(() => { if (A.mode === 'auto' && A.playing) scenario(A.sc + 1); }); } }
    }
    if (s.ease && s.ease(reduced.matches ? 9 : dt)) { s.sync(); E.dirty = true; }
    E.cameraTick(dt);
  };
  let last = 0;
  function frame(ts) {
    requestAnimationFrame(frame); const ms = ts - last; last = ts; if (A.hands) return; // hands: automated tests drive the clock
    if (document.hidden || !visible || !A.sim) return;
    A.tick(Math.min(.08, ms / 1000));
    if (E.dirty) { E.render(); if (ms < 400) E.tune(ms); }
    if (ts - lastUi > 100 && A.playing) { lastUi = ts; syncUI(); }
  }
  A.syncUI = syncUI;

  /* ---------- start ---------- */
  function start() {
    [...$('tabs').children].forEach((b, i) => b.addEventListener('click', () => A.select(i)));
    $('tabs').addEventListener('keydown', e => { const n = LAB.tabs.length, d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; let i = d ? (A.i + d + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1; if (i < 0) return; e.preventDefault(); A.select(i); $('tabs').children[i].focus(); });
    try { E.init($('gl'), $('stage'), $('labels')); } catch (err) { console.warn(err); const m = $('msg'); m.hidden = false; m.textContent = 'This lab needs WebGL to draw in 3D. Turn on hardware acceleration in your browser settings, or open the lab in a recent version of Chrome, Edge, Firefox or Safari.'; return; }
    $('zin').onclick = () => E.zoom(.8); $('zout').onclick = () => E.zoom(1.25); $('home').onclick = () => E.home();
    $('gl').addEventListener('keydown', e => { const f = { ArrowLeft: () => E.orbit(-.12, 0), ArrowRight: () => E.orbit(.12, 0), ArrowUp: () => E.orbit(0, -.08), ArrowDown: () => E.orbit(0, .08), '+': () => E.zoom(.8), '=': () => E.zoom(.8), '-': () => E.zoom(1.25), '0': () => E.home(), ' ': A.play }[e.key]; if (f) { e.preventDefault(); f(); } });
    new IntersectionObserver(x => { visible = x[x.length - 1].isIntersecting; E.dirty = true; }).observe($('stage'));
    document.addEventListener('visibilitychange', () => { E.dirty = true; });
    A.select(0); requestAnimationFrame(frame);
  }
  start();
})();
