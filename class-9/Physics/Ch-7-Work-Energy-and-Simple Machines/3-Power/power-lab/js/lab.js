/* Power lab. Needs three.js r128 (three.min.js). Includes three.js r128 example add-ons (MIT). */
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
			if ( ! ( dot( texel, vec4( 1.0 ) ) >= 0.0 && dot( texel, vec4( 1.0 ) ) < 60000.0 ) ) texel = vec4( 0.0, 0.0, 0.0, 1.0 );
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
			if ( ! ( dot( texel, vec4( 1.0 ) ) >= 0.0 && dot( texel, vec4( 1.0 ) ) < 60000.0 ) ) texel = vec4( 0.0, 0.0, 0.0, 1.0 );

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
/* Number formatting, canvas textures, and the reader for the modelled machines in /assets. */
(function () {
  const LAB = window.LAB = window.LAB || {}, T = THREE, K = LAB.kit = {}, AS = window.LAB_ASSETS;
  LAB.tabs = [];
  const rawHex = T.Color.prototype.setHex; T.Color.prototype.setHex = function (h) { return rawHex.call(this, h).convertSRGBToLinear(); }; // colours are given in sRGB, light is computed in linear
  const clamp = K.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  K.lerp = (a, b, t) => a + (b - a) * t; K.smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const memo = {}; K.once = (key, make) => memo[key] || (memo[key] = make());
  const minus = s => String(s).replace(/-/g, '−');
  LAB.fmt = (v, d = 1) => { const s = v.toFixed(d); return minus(+s === 0 ? s.replace('-', '') : s); };
  const F = LAB.fmt; LAB.J = (v, d = 2) => F(v, d) + ' J';
  K.canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
  K.mesh = (g, m, pos, shadow = true) => { const o = new T.Mesh(g, m); if (pos) o.position.set(...pos); o.castShadow = shadow; o.receiveShadow = true; return o; };

  /* ---------- assets ---------- */
  const img = {}, TX = {};
  K.loadImages = list => Promise.all(Object.entries(list).map(([k, u]) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { img[k] = i; ok(); }; i.onerror = () => no(new Error('image ' + k)); i.src = u; })));
  K.tex = (k, srgb, rep, plain) => { const id = k + (srgb ? 's' : '') + (rep || ''); if (TX[id]) return TX[id]; const t = new T.Texture(img[k]); t.encoding = srgb ? T.sRGBEncoding : T.LinearEncoding; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / rep, 1 / rep); } if (plain) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; } t.needsUpdate = true; return TX[id] = t; };
  const bytes = s => { const b = atob(s), n = b.length, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  const geoOf = d => {
    if (d._g) return d._g; const p = new Uint16Array(bytes(d.p)), n = p.length / 3, P = new Float32Array(n * 3), u = new Uint16Array(bytes(d.u)), U = new Float32Array(n * 2), l = new Uint16Array(bytes(d.l)), nr = new Int8Array(bytes(d.n)), N = new Int8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[3 * i + k] = d.lo[k] + p[3 * i + k] / 65535 * d.sp[k]; N[4 * i + k] = nr[3 * i + k]; } for (let k = 0; k < 2; k++) U[2 * i + k] = d.ul[k] + u[2 * i + k] / 65535 * d.us[k]; }
    const g = new T.BufferGeometry(), Q = new T.InterleavedBuffer(N, 4), L = new Float32Array(l.length); for (let i = 0; i < l.length; i++) L[i] = l[i] / 65535;
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.InterleavedBufferAttribute(Q, 3, 0, true)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('uv2', new T.BufferAttribute(L, 2));
    g.setIndex(new T.BufferAttribute(d.n4 ? new Uint32Array(bytes(d.i)) : new Uint16Array(bytes(d.i)), 1)); g.computeBoundingSphere(); d.p = d.n = d.u = d.l = d.i = null; return d._g = g;
  };
  /* Ambient light of the stage comes from its light map, so the environment picture only adds reflections there. */
  const baked = m => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', T.ShaderChunk.lights_fragment_maps.replace(/iblIrradiance \+= [^;]*;/, '') + '\n#ifdef USE_LIGHTMAP\nradiance*=clamp(dot(lightMapIrradiance,vec3(.8)),.35,1.);\n#endif\n'); if (m.userData.mirror) m.userData.mirror(sh); }; m.customProgramCacheKey = () => 'bk' + (m.userData.mirror ? 'm' : ''); return m; };
  /* Glass: clear when seen straight on, brighter at the edges and where it reflects a lamp. */
  const glass = m => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', 'float fr=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);float sp=dot(reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(.3333));gl_FragColor.a=clamp(max(opacity+fr*.22,sp*.30),0.,1.);'); }; m.customProgramCacheKey = () => 'glass'; return m; };
  const FLAT = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, TILE = { grain: .06, brushed: .09, smudge: .30 }, MC = {};
  K.material = (n, set) => {
    const id = n + '|' + set; if (MC[id]) return MC[id]; const [c, r, me, x] = AS.machines.mats[n]; let m;
    if (x.em) { m = new T.MeshStandardMaterial(Object.assign({ color: 0, roughness: .6 }, FLAT)); m.emissive.setRGB(...x.em); m.emissiveIntensity = x.es; return MC[id] = m; }
    if (x.glass) { m = glass(new T.MeshStandardMaterial({ color: c, roughness: r, transparent: true, opacity: x.glass, depthWrite: false, side: T.DoubleSide })); return MC[id] = m; }
    const coat = n === 'ceramic' || n === 'blue'; m = new T[coat ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial']({ color: c, roughness: r, metalness: me }); if (coat) { m.clearcoat = .55; m.clearcoatRoughness = .12; }
    if (x.tex) { m.roughnessMap = K.tex('t_' + x.tex, false, TILE[x.tex]); m.roughness = Math.min(1, r * 1.6); if (x.tex === 'grain') { m.bumpMap = m.roughnessMap; m.bumpScale = .00005; } }
    if (n === 'honey') m.side = T.DoubleSide;
    if (set === 'dais') { m.lightMap = K.tex('lm', true); m.lightMapIntensity = AS.hall.lmax; baked(m); } else m.aoMap = K.tex('ao_' + set); return MC[id] = m;
  };
  /* One movable part of a machine as a group of meshes, one per material. swap = { material name: replacement } */
  K.part = (set, part, swap) => { const g = new T.Group(), S = Object.assign({}, LAB.prints, swap); for (const [n, d] of Object.entries(AS.machines.geo[set][part])) { const m = S[n] || K.material(n, set), x = K.mesh(geoOf(d), m, null, !m.transparent && !(m.emissiveIntensity > 1.5)); x.name = n; if (m.transparent) x.renderOrder = 3; g.add(x); } return g; };
  /* Soft contact shadow of one machine: a dark card just above the stage. */
  K.contact = set => { const [a, b, c, d] = AS.machines.ct[set], m = K.mesh(new T.PlaneGeometry(b - a, d - c).rotateX(-Math.PI / 2), K.once('ct' + set, () => new T.ShaderMaterial(Object.assign({ transparent: true, depthWrite: false, uniforms: { t: { value: K.tex('ct_' + set) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;void main(){vec2 e=smoothstep(vec2(0.),vec2(.12),u)*smoothstep(vec2(0.),vec2(.12),1.-u);gl_FragColor=vec4(0.,0.,0.,(1.-texture2D(t,u).r)*e.x*e.y*.9);}' }, FLAT))), [(a + b) / 2, .0006, (c + d) / 2], false); m.receiveShadow = false; m.renderOrder = 1; return m; };

  /* ---------- printed labels and scales ---------- */
  const txt = LAB.txt = (g, s, x, y, px, c = '#1b1d1f', wt = 600, al = 'center') => { g.font = `${wt} ${px}px system-ui,"Segoe UI",sans-serif`; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  const print = (w, h, draw, o) => new T.MeshStandardMaterial(Object.assign({ map: K.canvasTex(w, h, draw), roughness: .5 }, FLAT, o));
  const plate = (w, h, bg, s, px, c) => print(w, h, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); txt(g, s, w / 2, h / 2 + 2, px, c, 750); });
  /* Upright scale in metres: lo..hi over the whole plate, a line every centimetre, a number every 10 cm. */
  const scale = (lo, hi, w = 128) => print(w, 2048, (g, W, H) => { g.fillStyle = '#e9edf0'; g.fillRect(0, 0, W, H); const Y = v => H - (v - lo) / (hi - lo) * H; for (let i = Math.ceil(lo * 100 - 1e-6); i <= hi * 100 + 1e-6; i++) { const t = i % 10 === 0, f = i % 5 === 0; g.fillStyle = t ? '#b01030' : '#26323c'; g.fillRect(0, Y(i / 100) - (t ? 3 : 1.4), W * (t ? .46 : f ? .32 : .2), t ? 6 : 2.8); if (t) txt(g, (i / 100).toFixed(1), W * .73, clamp(Y(i / 100), 22, H - 22), 46, '#10202e', 800); } });
  LAB.makePrints = () => {
    const dark = (w, h, s, px, c = '#9fd0ff') => plate(w, h, '#12181f', s, px, c);
    LAB.prints = {
      l_hoist: dark(1200, 66, 'MOTOR HOIST   0 – 20 kg', 42), l_gen: dark(1200, 66, 'FALLING-WEIGHT GENERATOR', 42), l_genr: dark(512, 121, 'GENERATOR', 78), l_led: dark(1200, 66, '32 LEDs   1 W EACH', 42), l_pump: dark(1200, 66, 'WATER LIFT   0 – 4 kg', 42), l_wheel: dark(1200, 66, 'WHEEL TEST RIG   0 – 600 W', 42), l_brake: dark(256, 150, 'BRAKE', 66, '#ffc24a'), l_ctl: dark(256, 94, 'POWER', 58, '#7fe0a0'), l_apps: dark(1200, 44, 'POWER AT HOME', 34),
      l_5kg: plate(256, 158, '#12181f', '5 kg', 96, '#ffffff'), lscale: scale(0, 1.04), gscale: scale(0, .84)
    };
  };
  /* A display that is redrawn only when its key changes. */
  K.screen = (px, py, glow = .95) => { const c = document.createElement('canvas'); c.width = px; c.height = py; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; const m = new T.MeshStandardMaterial(Object.assign({ color: 0x020304, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow, roughness: .18 }, FLAT)); let key = null; m.set = (k, draw) => { if (k === key) return; key = k; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#08131b'; g.fillRect(0, 0, px, py); draw(g, px, py); t.needsUpdate = true; }; return m; };

  /* Clock for motions with a known formula */
  LAB.timed = (s, after) => { const end = () => { s.done = s.t >= s.tmax - 1e-6; if (after) after(); }; s.t = 0; s.done = false; s.restart = () => { s.t = 0; s.done = false; }; s.step = dt => { s.t = Math.min(s.tmax, s.t + dt); end(); }; return s; };
  /* Slow, steady motion through D with gentle start and stop: at(t) gives s and v. */
  LAB.glide = (D, V0, r = .5) => { const V = Math.min(V0, D / r), T = 2 * r + (D - V * r) / V, up = t => { const u = t / r; return [V * r * (u * u * u - u * u * u * u / 2), V * u * u * (3 - 2 * u)]; }; return { T, at(t) { t = clamp(t, 0, T); if (t < r) { const q = up(t); return { s: q[0], v: q[1] }; } if (t > T - r) { const q = up(T - t); return { s: D - q[0], v: q[1] }; } return { s: V * r / 2 + V * (t - r), v: V }; } }; };

  /* ---------- pictures on the display ---------- */
  LAB.C = { K: '#5aa9ff', P: '#5fe3cb', H: '#ff6a76', E: '#ffc24a', T: '#e6f1f6', M: '#93adba' };
  LAB.big = (g, x, y, head, val, c) => { txt(g, head, x, y, 36, LAB.C.M, 650); txt(g, val, x, y + 68, 78, c, 780); };
  /* Energy bars with a joule scale. bars: [name, value, colour] */
  LAB.bars = (g, x, y, w, h, max, bars, title = 'Energy (J)') => {
    const st = [1, 2, 5, 10, 20].find(q => max / q <= 6), n = bars.length, bw = w / n; txt(g, title, x - 40, y - 42, 38, LAB.C.T, 700, 'left');
    for (let v = 0; v <= max + 1e-6; v += st) { const q = y + h - v / max * h; g.fillStyle = v ? 'rgba(150,190,205,.20)' : 'rgba(190,220,230,.7)'; g.fillRect(x, q - 1, w, v ? 2 : 3); txt(g, String(v), x - 14, q, 32, LAB.C.M, 600, 'right'); }
    bars.forEach(([a, v, c], i) => { const q = clamp(v / max, 0, 1) * h, X = x + bw * (i + .5), B = Math.min(110, bw * .62); g.fillStyle = c; g.fillRect(X - B / 2, y + h - q, B, q); txt(g, F(v, 1), X, y + h - q - 24, 36, c, 750); txt(g, a, X, y + h + 34, 34, LAB.C.T, 650); });
  };
  LAB.graph = (g, x, y, w, h, o) => {
    const X = v => x + v / o.x1 * w, Y = v => y + h - v / o.y1 * h; g.fillStyle = '#0c1c26'; g.fillRect(x, y, w, h);
    for (let v = 0; v <= o.y1 + 1e-6; v += o.ys) { g.fillStyle = 'rgba(150,190,205,.18)'; g.fillRect(x, Y(v) - 1, w, 2); txt(g, F(v, o.yd || 0), x - 12, Y(v), 32, LAB.C.M, 600, 'right'); } for (let v = 0; v <= o.x1 + 1e-6; v += o.xs) { g.fillStyle = 'rgba(150,190,205,.18)'; g.fillRect(X(v) - 1, y, 2, h); txt(g, F(v, o.xd || 0), X(v), y + h + 26, 32, LAB.C.M, 600); }
    txt(g, o.title, x - 40, y - 40, 38, LAB.C.T, 700, 'left'); txt(g, o.xl, x + w, y + h + 66, 32, LAB.C.M, 600, 'right');
    for (const l of o.lines) { g.strokeStyle = l.c; g.lineWidth = l.w || 7; g.lineJoin = 'round'; g.beginPath(); l.p.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke(); } for (const p of o.dots || []) { g.fillStyle = p[2] || '#fff'; g.beginPath(); g.arc(X(p[0]), Y(p[1]), p[3] || 13, 0, 7); g.fill(); }
  };
})();
/* ===== core/engine ===== */
/* One renderer for all tabs: room (kept slightly out of focus), experiment, bloom, ACES tone mapping, edge smoothing. */
(function () {
  const T = THREE, K = LAB.kit, E = LAB.engine = { dirty: true, adaptive: true, stats: {} };
  let ldr, fxaa, mirCam, mirRT, lvl = 0, R, cam, ctl, rt, bloom, quad, canvas, box, overlay, sim = null, W = 1, H = 1, pr = 1, bloomOn = true, zoomTo = null, flying = null, moved = false;
  let bgA, bgB, blur, back, bgKey = '';
  const envs = {}, v = new T.Vector3(), reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches, HF = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, stencilBuffer: true }, VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
  E.mirror = { tex: { value: null }, mat: { value: new T.Matrix4() }, on: { value: 1 } };
  /* The worktop reflects the apparatus: the scene is drawn once more from below and used as the reflection of the shiny surface. */
  E.polish = m => { m.userData.mirror = sh => {
    Object.assign(sh.uniforms, { mTex: E.mirror.tex, mMat: E.mirror.mat, mOn: E.mirror.on });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mMat;varying vec4 vMir;varying vec3 vMn;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 mw=modelMatrix*vec4(transformed,1.);vMn=mat3(modelMatrix)*objectNormal;vMir=mMat*mw;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D mTex;uniform float mOn;varying vec4 vMir;varying vec3 vMn;').replace('radiance*=clamp', `if(mOn>.5&&vMn.y>.9){vec2 q=vMir.xy/vMir.w;vec4 r=vec4(0.);float w=0.;for(int i=-2;i<=2;i++)for(int j=-3;j<=3;j++){float g=exp(-float(i*i)*.35-float(j*j)*.22);r+=min(texture2D(mTex,q+vec2(float(i)*.0022,float(j)*.0052)),vec4(6.))*g;w+=g;}r/=w;radiance=radiance*(1.-r.a)+r.rgb;}\nradiance*=clamp`);
  }; return m; };
  function drawMirror() {
    const y = sim.mirror, t = ctl.target, c = cam.position; mirCam.fov = cam.fov * 1.12; mirCam.aspect = cam.aspect; mirCam.near = cam.near; mirCam.far = cam.far; mirCam.updateProjectionMatrix();
    mirCam.position.set(c.x, 2 * y - c.y, c.z); mirCam.up.set(0, 1, 0).applyQuaternion(cam.quaternion); mirCam.up.y *= -1; mirCam.lookAt(t.x, 2 * y - t.y, t.z); mirCam.updateMatrixWorld();
    E.mirror.mat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mirCam.projectionMatrix).multiply(mirCam.matrixWorldInverse);
    const h = sim.hide.filter(o => o.visible); h.forEach(o => { o.visible = false; }); R.setRenderTarget(mirRT); R.clear(); R.render(sim.scene, mirCam); h.forEach(o => { o.visible = true; });
  }
  /* Reflections come from a path-traced panorama of the same room. */
  E.env = (name, max) => {
    if (envs[name]) return envs[name].texture; const p = new T.WebGLRenderTarget(1024, 512, HF), q = new T.FullScreenQuad(new T.ShaderMaterial({ uniforms: { t: { value: K.tex(name) }, m: { value: max } }, vertexShader: VS, fragmentShader: 'varying vec2 u;uniform sampler2D t;uniform float m;void main(){vec3 c=texture2D(t,u).rgb;c*=c;gl_FragColor=vec4(c*c*m,1.);}', depthTest: false }));
    const ac = R.autoClear; R.autoClear = false; R.setRenderTarget(p); q.render(R); R.autoClear = true; const pm = new T.PMREMGenerator(R); p.texture.mapping = T.EquirectangularReflectionMapping; p.texture.image = { width: 1024, height: 512 }; envs[name] = pm.fromEquirectangular(p.texture); pm.dispose(); p.dispose(); q.material.dispose(); R.setRenderTarget(null); R.autoClear = ac; return envs[name].texture;
  };
  E.init = (cv, stage, ov) => {
    canvas = cv; box = stage; overlay = ov;
    R = E.renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); R.setClearColor(0, 0); R.toneMapping = T.NoToneMapping; R.outputEncoding = T.LinearEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.info.autoReset = false;
    pr = 1.5; /* also on ordinary screens: thin metal edges stay smooth. E.tune lowers it on slow devices */ cam = E.camera = new T.PerspectiveCamera(28, 1, .1, 400); ctl = E.controls = new T.OrbitControls(cam, canvas);
    ctl.enableDamping = true; ctl.dampingFactor = .09; ctl.rotateSpeed = .6; ctl.panSpeed = .7; ctl.zoomSpeed = .7; ctl.addEventListener('start', () => { moved = true; zoomTo = null; flying = null; }); ctl.addEventListener('change', () => { E.dirty = true; });
    rt = new (R.capabilities.isWebGL2 ? T.WebGLMultisampleRenderTarget : T.WebGLRenderTarget)(4, 4, HF); mirCam = new T.PerspectiveCamera(); mirRT = new T.WebGLRenderTarget(4, 4, HF); E.mirror.tex.value = mirRT.texture;
    bgA = new T.WebGLRenderTarget(4, 4, HF); bgB = new T.WebGLRenderTarget(4, 4, Object.assign({ depthBuffer: false }, HF));
    blur = new T.FullScreenQuad(new T.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new T.Vector2() } }, vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: 'varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)*.075);c+=min(texture2D(t,u+d*float(i)).rgb,vec3(8.))*g;w+=g;}gl_FragColor=vec4(c/w,1.);}' }));
    back = new T.FullScreenQuad(new T.ShaderMaterial({ uniforms: { t: { value: bgA.texture } }, vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: 'varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,1.);}' }));
    bloom = new T.UnrealBloomPass(new T.Vector2(64, 64), .16, .55, 1.6); [bloom.renderTargetBright].concat(bloom.renderTargetsHorizontal, bloom.renderTargetsVertical).forEach(t => { t.texture.type = T.HalfFloatType; }); Object.assign(bloom.materialCopy, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
    quad = new T.FullScreenQuad(new T.ShaderMaterial({ uniforms: { t: { value: rt.texture }, exposure: { value: 1 } }, depthTest: false, depthWrite: false, vertexShader: VS,
      fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float exposure;
        vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
        vec3 aces(vec3 c){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);return clamp(B*fit(A*(c*exposure/.6)),0.,1.);}
        void main(){vec3 c=aces(texture2D(t,u).rgb);vec2 q=u-.5;c*=1.-.32*smoothstep(.25,.85,length(q)*1.2);c=mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308))));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}` }));
    ldr = new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    fxaa = new T.FullScreenQuad(new T.ShaderMaterial({ uniforms: { t: { value: ldr.texture }, p: { value: new T.Vector2() } }, depthTest: false, depthWrite: false, vertexShader: VS,
      fragmentShader: `varying vec2 u;uniform sampler2D t;uniform vec2 p;const vec3 L=vec3(.299,.587,.114);
        void main(){vec3 m=texture2D(t,u).rgb;float a=dot(texture2D(t,u+vec2(-1.,-1.)*p).rgb,L),b=dot(texture2D(t,u+vec2(1.,-1.)*p).rgb,L),c=dot(texture2D(t,u+vec2(-1.,1.)*p).rgb,L),d=dot(texture2D(t,u+vec2(1.,1.)*p).rgb,L),e=dot(m,L);
        float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));if(hi-lo<max(.06,hi*.16)){gl_FragColor=vec4(m,1.);return;}vec2 q=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=max((a+b+c+d)*.03125,.0078);q=clamp(q/(min(abs(q.x),abs(q.y))+r),-8.,8.)*p;
        vec3 A=.5*(texture2D(t,u+q*(-.16667)).rgb+texture2D(t,u+q*.16667).rgb),B=A*.5+.25*(texture2D(t,u-q*.5).rgb+texture2D(t,u+q*.5).rgb);float l=dot(B,L);gl_FragColor=vec4(mix(m,l<lo||l>hi?A:B,.8),1.);}` }));
    new ResizeObserver(() => E.resize()).observe(box);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); E.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { E.lost = false; const n = Object.keys(envs); n.forEach(k => { delete envs[k]; }); const A = window.LAB_ASSETS; n.forEach(k => E.env(k, 30)); E.scenes.forEach(s => { s.environment = E.env(s.userData.env, 30); }); bgKey = ''; if (sim) { E.resize(); E.render(); } });
    E.resize();
  };
  E.scenes = new Set();
  /* A scene lit by the panorama and one key lamp with soft shadows. */
  E.stage = (env, span, key = 1.1, tgt = [0, 0, 0]) => {
    const s = new T.Scene(); s.userData.env = env; s.environment = E.env(env, 30); E.scenes.add(s); const root = new T.Group(); s.add(root);
    if (key) { const k = new T.DirectionalLight(0xfff0de, key), L = span; k.position.set(tgt[0] - L * .35, tgt[1] + L * 1.15, tgt[2] + L * .55); k.target.position.set(...tgt); s.add(k.target); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); const c = k.shadow.camera; c.left = -L * .56; c.right = L * .56; c.top = L * .4; c.bottom = -L * .4; c.near = L * .2; c.far = L * 2.4; k.shadow.bias = -.0006; k.shadow.normalBias = L * .0009; k.shadow.radius = 3; s.add(k); }
    return { scene: s, root };
  };
  const plain = s => s.scene.traverse(o => { if (o.isDirectionalLight) o.castShadow = false; });
  E.setSim = s => { sim = s; bgKey = ''; if (s && lvl > 2) plain(s); overlay.textContent = ''; moved = false; if (s) { s.labels.forEach(l => { l.el = null; }); quad.material.uniforms.exposure.value = s.exposure || 1.55; E.home(true); } E.dirty = true; };
  const insets = () => H < 420 ? [42, 44] : [40, 48];
  function homePose() {
    const c = sim.cam, [a, b] = insets(), asp = W / H, narrow = K.clamp((1.25 - asp) / .6, 0, 1); cam.fov = K.lerp(28, c.fovNarrow || 28, narrow); const tv = Math.tan(cam.fov * Math.PI / 360), w = K.lerp(c.w, c.wNarrow || c.w, narrow), d = Math.max(w / 2 / (tv * asp), c.h / 2 / (tv * (H - a - b) / H)), t = new T.Vector3(...c.target); return { t, p: new T.Vector3(...c.dir).normalize().multiplyScalar(d).add(t), d };
  }
  E.home = now => {
    if (!sim) return; const q = homePose(); moved = false; zoomTo = null; ctl.minDistance = q.d * (sim.cam.min || .22); ctl.maxDistance = Math.min(q.d * (sim.cam.max || 1.35), sim.cam.far || 1e9); ctl.maxPolarAngle = sim.cam.maxPolar || 1.5; ctl.minPolarAngle = .12;
    cam.near = q.d * .02; cam.far = sim.cam.view || Math.max(q.d * 12, 60); cam.updateProjectionMatrix(); if (now || reduced()) { ctl.target.copy(q.t); cam.position.copy(q.p); ctl.update(); flying = null; } else flying = { u: 0, p0: cam.position.clone(), t0: ctl.target.clone(), ...q }; E.dirty = true;
  };
  E.zoom = k => { moved = true; flying = null; const d = cam.position.distanceTo(ctl.target); zoomTo = K.clamp((zoomTo || d) * k, ctl.minDistance, ctl.maxDistance); E.dirty = true; };
  E.orbit = (da, dp) => { moved = true; flying = null; const o = cam.position.clone().sub(ctl.target), s = new T.Spherical().setFromVector3(o); s.theta += da; s.phi = K.clamp(s.phi + dp, ctl.minPolarAngle, ctl.maxPolarAngle); cam.position.copy(ctl.target).add(o.setFromSpherical(s)); E.dirty = true; };
  E.resize = () => {
    if (!R) return; const r = box.getBoundingClientRect(); W = Math.max(2, Math.round(r.width)); H = Math.max(2, Math.round(r.height)); R.setPixelRatio(pr); R.setSize(W, H, false); const w = Math.round(W * pr), h = Math.round(H * pr); rt.setSize(w, h); bloom.setSize(w >> 1, h >> 1); ldr.setSize(w, h); fxaa.material.uniforms.p.value.set(1 / w, 1 / h); mirRT.setSize(w >> 1, h >> 1); bgA.setSize(w, h); bgB.setSize(w, h); bgKey = '';
    if (sim && !moved) E.home(true); E.dirty = true; if (sim) E.render();
  };
  E.cameraTick = dt => {
    if (flying) { flying.u = Math.min(1, flying.u + dt / .6); const k = K.smooth(flying.u); cam.position.lerpVectors(flying.p0, flying.p, k); ctl.target.lerpVectors(flying.t0, flying.t, k); if (flying.u >= 1) flying = null; E.dirty = true; }
    if (zoomTo) { const o = cam.position.clone().sub(ctl.target), d = o.length(), n = reduced() ? zoomTo : d + (zoomTo - d) * Math.min(1, dt * 9); cam.position.copy(ctl.target).add(o.setLength(n)); if (Math.abs(n - zoomTo) < zoomTo * .002) zoomTo = null; E.dirty = true; }
    if (sim) { const p = sim.cam.pan || sim.cam.w * .35, c = sim.cam.target, t = ctl.target, ox = t.x, oy = t.y, oz = t.z; t.set(K.clamp(ox, c[0] - p, c[0] + p), K.clamp(oy, Math.max(c[1] - p * .3, sim.cam.floor === undefined ? -9 : sim.cam.floor), c[1] + p * .5), K.clamp(oz, c[2] - p * .5, c[2] + p * .5)); cam.position.x += t.x - ox; cam.position.y += t.y - oy; cam.position.z += t.z - oz; }
    ctl.enableDamping = !flying; ctl.update();
    if (sim) { const b = sim.cam.box, p = cam.position, x = p.x, y = p.y, z = p.z; p.set(K.clamp(x, b[0], b[1]), K.clamp(y, b[2], b[3]), K.clamp(z, b[4], b[5])); if (p.x !== x || p.y !== y || p.z !== z) cam.lookAt(ctl.target); } // stay inside the building
  };
  const pass = (src, dst, x, y) => { blur.material.uniforms.t.value = src.texture; blur.material.uniforms.d.value.set(x, y); R.setRenderTarget(dst); blur.render(R); };
  E.render = () => {
    if (!sim || E.lost) return; const w = rt.width, h = rt.height; R.info.reset(); cam.aspect = W / H; const [a, b] = insets(); cam.setViewOffset(W, H, 0, (b - a) / 2, W, H); { const d = cam.position.distanceTo(ctl.target); cam.near = d * .12; cam.far = sim.cam.view || d + 6; } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (sim.bg) { // the room is fixed, so it is drawn again only when the view changes
      const e = cam.matrixWorld.elements, key = w + '|' + h + '|' + cam.fov + '|' + Array.from(e, x => x.toFixed(5)).join(); if (key !== bgKey) { bgKey = key; const n = cam.near, f = cam.far; cam.near = .06; cam.far = 24; cam.updateProjectionMatrix(); R.setRenderTarget(bgA); R.clear(); R.render(sim.bg, cam); cam.near = n; cam.far = f; cam.updateProjectionMatrix(); const s = .0011 * (sim.soft === undefined ? 1 : sim.soft); pass(bgA, bgB, s * h / w, 0); pass(bgB, bgA, 0, s); }
    }
    const mir = sim.mirror !== undefined && lvl < 1; E.mirror.on.value = mir ? 1 : 0; R.shadowMap.autoUpdate = true; if (mir) { drawMirror(); R.shadowMap.autoUpdate = false; }
    R.setRenderTarget(rt); R.clear(); R.autoClear = false; if (sim.bg) back.render(R); R.render(sim.scene, cam); layoutLabels();
    if (bloomOn) bloom.render(R, null, rt, 0, false); R.autoClear = true; quad.material.uniforms.t.value = rt.texture; R.setRenderTarget(ldr); quad.render(R); R.setRenderTarget(null); fxaa.render(R); E.stats.calls = R.info.render.calls; E.stats.tris = R.info.render.triangles; E.dirty = false;
  };
  /* Labels are DOM text so they stay sharp; they are pushed apart when they would overlap. */
  function layoutLabels() {
    const act = [];
    for (const l of sim.labels) {
      let e = l.el; if (!e) { e = l.el = document.createElement('div'); e.className = 'lb ' + (l.cls || ''); e.innerHTML = '<b></b><i></i>'; overlay.appendChild(e); e._t = null; }
      const txt = typeof l.text === 'function' ? l.text() : l.text; let show = !!txt; if (show) { v.set(0, 0, 0); l.at(v); if (sim.off) v.x += sim.off; v.project(cam); show = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.0; }
      if (e._s !== show) { e.style.display = show ? '' : 'none'; e._s = show; } if (!show) continue;
      if (e._t !== txt) { e.firstChild.textContent = txt; e._t = txt; e._w = e.offsetWidth; e._h = e.firstChild.offsetHeight; }
      act.push({ e, x: (v.x * .5 + .5) * W, y: (-v.y * .5 + .5) * H, w: e._w, h: e._h, pr: l.pr || 0, lift: l.lift === undefined ? 12 : l.lift });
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
  E.tune = ms => { if (!E.adaptive) return; acc += ms; if (++cnt < 45) return; const a = acc / cnt; acc = cnt = 0; if (a > 34 && lvl < 3) { lvl++; if (lvl === 1) { pr = Math.min(pr, 1); E.resize(); } if (lvl === 2) bloomOn = false; if (lvl === 3) { pr = .75; plain(sim); E.resize(); } E.dirty = true; } E.stats.level = lvl; };
  E.disposeSim = s => { E.scenes.delete(s.scene); s.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { if (m.emissiveMap) m.emissiveMap.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); if (o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } }); };
})();
/* ===== models/power station ===== */
/* The control room, the stage and the shared instruments. Lengths are in metres; the stage top is y = 0. */
(function () {
  const LAB = window.LAB, K = LAB.kit, E = LAB.engine, T = THREE, AS = window.LAB_ASSETS;
  LAB.G = 9.8;
  /* The room is a path-traced picture projected from its middle onto its own floor, walls and ceiling. */
  const hall = () => K.once('hall', () => {
    const s = new T.Scene(), m = new T.ShaderMaterial({ side: T.BackSide, uniforms: { t: { value: K.tex('pano', false, 0, true) }, m: { value: AS.hall.pmax * .55 } }, vertexShader: 'varying vec3 p;void main(){p=position-vec3(0.,.95,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform sampler2D t;uniform float m;void main(){vec3 d=normalize(p);vec2 q=vec2(atan(d.x,-d.z)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5);vec3 c=texture2D(t,q).rgb;c*=c;gl_FragColor=vec4(min(c*c*m,vec3(9.)),1.);}' });
    const w = new T.Mesh(new T.BoxGeometry(14, 4.9, 13).translate(0, 2.15, 0), m); w.frustumCulled = false; s.add(w); return s;
  });
  LAB.stage = (key = 1.5) => {
    const { scene, root } = E.stage('env', 3.6, key, [0, .5, 0]), s = { scene, root, bg: hall(), mirror: 0, hide: [], t: 0, done: false }, d = K.part('dais', 'dais'); d.children.forEach(m => { m.castShadow = false; if (m.name === 'stage') E.polish(m.material); }); scene.add(d); s.hide.push(d);
    s.add = (set, part, p = [0, 0, 0], o = {}) => { const g = K.part(set, part, o.swap); g.position.set(...p); if (o.ry) g.rotation.y = o.ry; if (o.k) g.scale.setScalar(o.k); (o.par || root).add(g); if (o.ct) { const c = K.contact(set), h = new T.Group(); h.add(c); h.position.set(p[0], 0, p[2]); h.rotation.y = o.ry || 0; h.scale.setScalar(o.k || 1); root.add(h); s.hide.push(h); } return g; };
    s.display = (x, z, ry = 0, k = 1) => { const m = K.screen(1180, 692); s.add('display', 'display', [x, 0, z], { ry, k, swap: { screen: m }, ct: true }); return m; };
    /* Gauge: one glass tube for each quantity, all with the same scale */
    s.meter = (x, z, max, list, o = {}) => { const k = o.k || 1.15, y = 0, fs = list.map(([name, c], i) => { const q = x + (i - (list.length - 1) / 2) * .165; s.add('meter', 'tube', [q, y, z], { k, ct: true }); const m = new T.MeshStandardMaterial({ color: 0, emissive: c, emissiveIntensity: .85, roughness: .4 }), f = K.mesh(new T.CylinderGeometry(.0165, .0165, 1, 28).translate(0, .5, 0), m, [q, y + .0595 * k, z], false), cap = K.mesh(new T.CylinderGeometry(.0185, .0185, .006, 28), K.material('steel', 'meter'), [q, y, z], false); f.scale.set(k, 1, k); cap.scale.set(k, 1, k); root.add(f, cap); return { f, cap, q, y: y + .0595 * k }; });
      return { set(v) { v.forEach((e, i) => { const h = K.clamp(e / max, 0, 1) * .5 * k; fs[i].f.scale.y = Math.max(h, 1e-4); fs[i].f.visible = h > 1e-3; fs[i].cap.position.y = fs[i].y + h + .003; }); }, labels: list.map((l, i) => ({ cls: l[2], pr: 1, text: l[0], at: v => v.set(fs[i].q, y + .585 * k, z), lift: 6 })) }; };
    /* Motor hoist: 5 kg discs on a hanger, or a sealed canister. y = height lifted. */
    s.hoist = (x, z, sealed) => {
      s.add('hoist', 'frame', [x, 0, z], { ct: true }); const drum = s.add('hoist', 'drum', [x, 1.516, z]), w = new T.Group(); root.add(w); w.add(K.part('hoist', 'hanger')); const ds = [0, 1, 2, 3].map(i => { const d = K.part('hoist', 'disc'); d.position.y = .012 + .0415 * i; d.rotation.y = [0, .35, -.3, .15][i]; w.add(d); return d; }), can = sealed ? K.part('hoist', 'can', { canlabel: sealed }) : null; if (can) { can.position.y = .012; w.add(can); } const cord = LAB.cord(root, .0028);
      return { x, z, set(m, y, hide) { drum.rotation.x = -y / .05; w.position.set(x, .07 + y, z + .052); ds.forEach((d, i) => { d.visible = !hide && i < Math.round(m / 5); }); if (can) can.visible = !!hide; cord.set([x, .07 + y + .343, z + .052], [x, 1.516, z + .052]); } };
    };
    return s;
  };
  /* Straight cable between two points */
  LAB.cord = (root, r = .0016, c = 0x9aa4ac) => { const m = K.mesh(new T.CylinderGeometry(r, r, 1, 10).rotateZ(Math.PI / 2).translate(.5, 0, 0), new T.MeshStandardMaterial({ color: c, roughness: .35, metalness: .9 })); root.add(m); const D = new T.Vector3(), X = new T.Vector3(1, 0, 0); m.set = (a, b) => { D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); m.scale.set(D.length() || 1e-5, 1, 1); m.position.set(...a); m.quaternion.setFromUnitVectors(X, D.normalize()); }; return m; };
  /* Force arrow along x; dir = -1 or 1 */
  LAB.arrow = (root, c) => { const g = new T.Group(), m = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .55, roughness: .35 }), a = K.mesh(new T.CylinderGeometry(.0085, .0085, 1, 20).rotateZ(-Math.PI / 2).translate(.5, 0, 0), m), b = K.mesh(new T.ConeGeometry(.024, .055, 28).rotateZ(-Math.PI / 2), m); g.add(a, b); root.add(g); g.put = (x, y, z, L, dir) => { g.visible = L > .03; g.position.set(x, y, z); g.rotation.y = dir < 0 ? Math.PI : 0; a.scale.x = Math.max(.001, L - .05); b.position.x = L - .0275; }; return g; };
  /* Lift through D in exactly T seconds, from rest to rest. */
  LAB.run = (D, T) => { const r = Math.min(.3, T * .2); return LAB.glide(D, D / (T - r), r); };
  LAB.W = (v, d = 1) => LAB.fmt(v, d) + ' W';
  LAB.view = o => Object.assign({ target: [0, .80, 0], dir: [-.10, .13, 1], w: 2.95, h: 1.86, wNarrow: 2.8, fovNarrow: 44, far: 6, min: .25, max: 1.25, floor: .1, box: [-5.2, 5.2, .06, 3.2, -4.4, 5.8] }, o);
  LAB.trial = (log, r, same) => { if (!log.some(q => same(q, r))) { log.push(r); if (log.length > 6) log.shift(); } };
})();
/* ===== tabs/1-what is power ===== */
/* Two motor hoists lift loads through 1 m. Work is equal for equal loads; the faster hoist has more power. */
(function () {
  const LAB = window.LAB, F = LAB.fmt, C = LAB.C, XS = [-1.02, -.22], T0 = .6, H = 1, N = ['A', 'B'];
  LAB.tabs.push({
    nav: 'What is power?', title: 'Power is the rate of doing work', startLabel: 'Start both hoists', table: true, tableTitle: 'Compare the hoists', hold: 3,
    explain: 'Both hoists lift their load by 1.0 m. Equal loads need equal work. The hoist that does the work in less time has more power.',
    params: [{ key: 'ma', type: 'range', label: 'Hoist A: load', min: 10, max: 20, step: 5, fmt: v => v + ' kg', def: 10, physical: true }, { key: 'pa', type: 'range', label: 'Hoist A: motor power', min: 20, max: 100, step: 10, fmt: v => v + ' W', def: 30, physical: true }, { key: 'mb', type: 'range', label: 'Hoist B: load', min: 10, max: 20, step: 5, fmt: v => v + ' kg', def: 10, physical: true }, { key: 'pb', type: 'range', label: 'Hoist B: motor power', min: 20, max: 100, step: 10, fmt: v => v + ' W', def: 60, physical: true }],
    reads: [{ k: 'wa', label: 'A: work done so far', c: 'cyan' }, { k: 'wb', label: 'B: work done so far', c: 'net' }, { k: 'ta', label: 'A: lifting time' }, { k: 'tb', label: 'B: lifting time' }],
    steps: ['Give both hoists 10 kg. Set A to 30 W and B to 60 W. Which one finishes first?', 'Compare the work done by A and B at the end. Is it different?', 'Give B 20 kg and keep 60 W. Predict the result, then test it.', 'Look at the graph. Which line is steeper, and why?'],
    remember: ['Power is the work done each second: P = W ÷ t.', 'The SI unit is the watt: 1 W = 1 J/s. 1 kW = 1000 W.', 'More power does not mean more work. It means the same work in less time.'],
    auto: [{ set: { ma: 10, pa: 30, mb: 10, pb: 60 }, say: 'Same work. B has twice the power, so it needs half the time.' }, { set: { ma: 10, pa: 40, mb: 20, pb: 40 }, say: 'Same power. B does twice the work, so it needs twice the time.' }, { set: { ma: 10, pa: 40, mb: 20, pb: 80 }, say: 'B does twice the work with twice the power: a tie.' }],
    note: 'Real speed. Power means average useful power. Simplified: light hook and cable, no friction.',
    build() {
      const s = LAB.stage(), ho = XS.map(x => s.hoist(x, 0)), mon = s.display(.98, -.34, -.16, 1.08);
      Object.assign(s, {
        cam: LAB.view({ target: [-.03, .83, 0], w: 3.1, wNarrow: 2.9 }), reset() { const P = s.P; s.q = [[P.ma, P.pa], [P.mb, P.pb]].map(([m, p]) => { const E = m * LAB.G * H, T = E / p; return { m, p, E, T, g: LAB.run(H, T) }; }); s.tmax = T0 + Math.max(s.q[0].T, s.q[1].T) + .5; s.restart(); },
        sync() {
          const t = Math.max(0, s.t - T0); s.q.forEach((q, i) => { const z = q.g.at(t); q.s = t >= q.T ? H : z.s; q.w = q.m * LAB.G * q.s; q.now = Math.min(t, q.T); q.end = t >= q.T - 1e-6; ho[i].set(q.m, q.s); });
          mon.set(s.q.map(q => q.m + '|' + q.p + '|' + q.s.toFixed(3)).join() + t.toFixed(1), g => {
            const lines = s.q.map((q, i) => { const p = []; for (let k = 0; k <= 40; k++) { const u = q.now * k / 40; p.push([u, q.m * LAB.G * q.g.at(u).s]); } return { p, c: i ? C.E : C.K, w: 8 }; }); const lt = Math.max(s.q[0].T, s.q[1].T) <= 5, lw = Math.max(s.q[0].E, s.q[1].E) <= 100; LAB.graph(g, 125, 110, 640, 460, { title: 'Work done (J)', xl: 'time (s)', x1: lt ? 5 : 10, xs: lt ? 1 : 2, y1: lw ? 100 : 200, ys: lw ? 20 : 50, lines, dots: s.q.map((q, i) => [q.now, q.w, i ? C.E : C.K, 14]) });
            s.q.forEach((q, i) => { const y = 90 + i * 300, c = i ? C.E : C.K; LAB.txt(g, 'HOIST ' + N[i], 980, y, 42, c, 800); LAB.txt(g, F(q.w, 0) + ' J', 980, y + 78, 72, C.T, 800); LAB.txt(g, 'in ' + F(q.now, 1) + ' s', 980, y + 146, 48, C.M, 700); });
          });
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.t - T0) + ' s',
        read() {
          const [a, b] = s.q, r = b.p / a.p, e = b.E / a.E, tie = Math.abs(a.T - b.T) < .005, f = tie ? 'Both finish together' : (a.T < b.T ? 'A' : 'B') + ' finishes first', cmp = e === 1 ? (r === 1 ? 'Equal work in equal time means equal power.' : 'Both did the same work. The hoist with more power did it in less time.') : tie ? 'One hoist did more work in the same time, so it has more power.' : r === 1 ? 'Both have the same power. The heavier load needs more work, so it takes longer.' : 'The loads need different amounts of work. Divide each work by its time to compare power.';
          return { r: { wa: F(a.w, 0) + ' J', wb: F(b.w, 0) + ' J', ta: F(a.now, 2) + ' s', tb: F(b.now, 2) + ' s' }, table: { head: ['Hoist', 'Work W (J)', 'Time t (s)', { t: 'P = W ÷ t (W)', c: 'net' }], rows: s.q.map((q, i) => [N[i], F(q.E, 0), q.end ? F(q.T, 2) : '–', q.end ? F(q.p, 0) : '–']) }, verdict: s.done ? ['equation rest', f, cmp] : s.t <= T0 ? ['equation', 'P = W ÷ t', `Work needed: A ${F(a.E, 0)} J, B ${F(b.E, 0)} J. Which hoist will finish first?`] : ['equation', 'Work = m × g × h', 'Each motor does work on its load. The work done grows as the load rises.'] };
        },
        labels: [0, 1].flatMap(i => [{ cls: i ? 'gold' : 'cyan', pr: 7, text: () => `${N[i]}: ${s.q[i].m} kg${s.q[i].end ? ', ' + F(s.q[i].T, 1) + ' s' : ''}`, at: v => v.set(XS[i], .07 + s.q[i].s + .19, .12), lift: 10 }, { pr: 5, text: () => `Motor ${s.q[i].p} W`, at: v => v.set(XS[i] + .20, 1.58, 0), lift: 8 }]).concat([{ pr: 3, text: () => s.t > T0 ? '' : 'Height scale (m)', at: v => v.set(XS[0] - .19, .72, -.07), lift: 0 }])
      }); LAB.timed(s); return s;
    }
  });
})();

/* ===== tabs/2-power and brightness ===== */
/* The same weight falls quickly or slowly. The generator delivers the same energy, but at a different rate. */
(function () {
  const LAB = window.LAB, K = LAB.kit, T = THREE, F = LAB.fmt, C = LAB.C, X = -.85, PX = X + .82, T0 = .6, H = .8, GEN = .8;
  LAB.tabs.push({
    nav: 'Energy per second', title: 'Same energy, different power', startLabel: 'Release the weight', table: true, tableTitle: 'Your trials', hold: 3,
    explain: 'A falling weight turns a generator that lights LEDs. Each LED needs 1 W. A quick fall delivers the energy in a short time, so more LEDs light up, but not for long.',
    params: [{ key: 'm', type: 'range', label: 'Falling mass m', min: 5, max: 10, step: 5, fmt: v => v + ' kg', def: 5, physical: true }, { key: 'T', type: 'range', label: 'Time to fall t', min: 3, max: 12, step: 1, fmt: v => v + ' s', def: 4, physical: true }],
    reads: [{ k: 'p', label: 'Electrical power now', c: 'net' }, { k: 'n', label: 'LEDs lit now' }, { k: 'e', label: 'Electrical energy so far', c: 'teal' }, { k: 'a', label: 'Average power', c: 'net' }],
    steps: ['Release 5 kg with a fall time of 4 s. Count the lit LEDs.', 'Change the time to 8 s. Are there more LEDs or fewer? For how long?', 'Compare the shaded areas on the display.', 'Use 10 kg. Which time gives the same power as 5 kg in 4 s?'],
    remember: ['Power is also the energy transferred each second: P = E ÷ t.', 'The same energy in half the time means twice the power.', 'On a power–time graph, the area under the line is the energy.'],
    auto: [{ set: { m: 5, T: 4 }, say: 'A quick fall: high power for a short time.' }, { set: { m: 5, T: 8 }, say: 'Twice the time: half the power, but the same energy.' }, { set: { m: 10, T: 8 }, say: 'Twice the energy in 8 s: the power of the first run again.' }],
    note: 'Real speed. Simplified: a brake keeps the fall slow and steady. The generator turns 80 % of the energy into electrical energy.',
    build() {
      const s = LAB.stage(); s.add('gen', 'frame', [X, 0, 0], { ct: true }); s.add('gen', 'panel', [PX, 0, 0]); const rot = s.add('gen', 'rotor', [X, 1.17, -.07]), w = new T.Group(); s.root.add(w); w.add(K.part('hoist', 'hanger')); const ds = [0, 1].map(i => { const d = K.part('hoist', 'disc'); d.position.y = .012 + .0415 * i; d.rotation.y = i * .3; w.add(d); return d; }), cord = LAB.cord(s.root, .0028);
      const led = new T.InstancedMesh(new T.SphereGeometry(.0205, 20, 10, 0, 7, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, .72), new T.MeshBasicMaterial(), 32), M = new T.Matrix4(), col = new T.Color(); for (let i = 0; i < 32; i++) { M.setPosition(PX - .2415 + (i % 8) * .069, .46 + (1.5 - (i >> 3)) * .069, .0225); led.setMatrixAt(i, M); led.setColorAt(i, col); } led.frustumCulled = false; s.root.add(led);
      const glow = new T.PointLight(0xffe2b0, 0, 2.4, 2); glow.position.set(PX, .46, .25); s.root.add(glow); const mon = s.display(1.0, -.34, -.16, 1.08), mt = s.meter(.52, .10, 80, [['Energy (J)', 0x00b894, 'teal']]); let log = [], prev = null, cur = null; s.log = () => log;
      const pt = (g, m, t) => m * LAB.G * g.at(t).v * GEN;
      Object.assign(s, {
        cam: LAB.view({ target: [.0, .70, 0], h: 1.66, w: 3.0, wNarrow: 2.8 }), clear() { log = []; prev = null; }, manual() { log = []; prev = null; cur = null; s.reset(); },
        reset() { const { m, T: q } = s.P; if (s.done && cur) prev = cur; s.g = LAB.run(H, q); cur = { m, T: q, g: s.g }; if (prev && prev.m === m && prev.T === q) prev = null; s.tmax = T0 + q + .5; s.restart(); },
        sync() {
          const { m, T: q } = s.P, t = K.clamp(s.t - T0, 0, q), z = t >= q ? { s: H, v: 0 } : s.g.at(t); s.now = t; s.E = m * LAB.G * H * GEN; s.el = s.E * z.s / H; s.p = m * LAB.G * z.v * GEN; s.h = H - z.s; s.avg = s.E / q; rot.rotation.z = z.s / .05;
          const cy = .07 + s.h; w.position.set(X - .05, cy, .05); ds[1].visible = m > 5; cord.set([X - .05, cy + .343, .05], [X - .05, 1.17, .05]); s.lit = 0;
          for (let i = 0; i < 32; i++) { const b = K.clamp(s.p - i, 0, 1); if (b > .5) s.lit++; const u = .02 + b * 3.2; led.setColorAt(i, col.setRGB(u, u * (b ? .86 : 1), u * (b ? .58 : 1))); } led.instanceColor.needsUpdate = true; glow.intensity = Math.min(1.6, s.p / 14); mt.set([s.el]);
          mon.set([m, q, t.toFixed(2), prev && prev.T, prev && prev.m].join(), g => {
            const x = 125, y = 110, W = 640, HH = 460, x1 = 12, y1 = 24, sx = v => x + v / x1 * W, sy = v => y + HH - v / y1 * HH, area = (r, to, c, a) => { g.beginPath(); g.moveTo(sx(0), sy(0)); for (let k = 0; k <= 60; k++) { const u = to * k / 60; g.lineTo(sx(u), sy(pt(r.g, r.m, u))); } g.lineTo(sx(to), sy(0)); g.closePath(); g.globalAlpha = a; g.fillStyle = c; g.fill(); g.globalAlpha = 1; };
            LAB.graph(g, x, y, W, HH, { title: 'Power (W)', xl: 'time (s)', x1, xs: 2, y1, ys: 4, lines: [] }); if (prev) { area(prev, prev.T, C.K, .30); const a = prev.m * LAB.G * H * GEN / prev.T; LAB.txt(g, 'last run', sx(prev.T / 2), sy(a / 2) - (Math.abs(a - s.avg) < 1 ? 26 : 0), 32, C.K, 700); } area(cur, t, C.E, .85);
            LAB.big(g, 980, 110, 'POWER NOW', LAB.W(s.p), C.E); LAB.big(g, 980, 310, 'ENERGY (AREA)', F(s.el, 1) + ' J', C.P); LAB.big(g, 980, 510, 'TIME', F(t, 1) + ' s', C.T);
          });
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.now) + ' s',
        read() {
          const { m, T: q } = s.P; return { r: { p: LAB.W(s.p), n: String(s.lit), e: F(s.el, 1) + ' J', a: s.done ? LAB.W(s.avg) : '–' }, table: { head: ['m (kg)', { t: 'Energy E (J)', c: 'teal' }, 'Time t (s)', { t: 'P = E ÷ t (W)', c: 'net' }], rows: log.length ? log.map(r => { const e = r[0] * LAB.G * H * GEN; return [F(r[0], 0), F(e, 1), F(r[1], 0), F(e / r[1], 1)]; }) : [['–', '–', '–', '–']] }, verdict: s.done ? ['equation rest', `P = ${F(s.E, 1)} J ÷ ${q} s = ${LAB.W(s.avg)}`, `The generator delivered ${F(s.E, 1)} J. A different time changes the power, not the energy.`] : s.t <= T0 ? ['equation', 'P = E ÷ t', `Energy the generator will deliver: 0.8 × ${m} × 9.8 × 0.80 = ${F(s.E, 1)} J. How many LEDs will light up?`] : ['equation', `${LAB.W(s.p)} = ${F(s.p, 1)} J each second`, 'The generator changes the energy of the weight into electrical energy, second by second.'] };
        },
        labels: [{ cls: 'teal', pr: 7, text: () => `${s.P.m} kg`, at: v => v.set(X - .05, .07 + s.h + .12, .12), lift: 10 }, { pr: 5, text: 'Generator', at: v => v.set(X, 1.35, -.05), lift: 6 }, { cls: 'gold', pr: 6, text: () => s.lit ? `${s.lit} LEDs lit` : 'LEDs, 1 W each', at: v => v.set(PX, .64, 0), lift: 10 }, ...mt.labels]
      }); LAB.timed(s, () => { const { m, T: q } = s.P; if (s.done && LAB.app.mode === 'manual') LAB.trial(log, [m, q], (a, b) => a[0] === b[0] && a[1] === b[1]); }); return s;
    }
  });
})();

/* ===== tabs/3-measure power ===== */
/* A pump lifts water from one tank to another. Mass, height and time give its useful power. */
(function () {
  const LAB = window.LAB, K = LAB.kit, T = THREE, F = LAB.fmt, C = LAB.C, X = -.62, T0 = .5, AREA = .346 * .266, V0 = 10, PW = { 1: 2, 2: 4, 3: 6 }, L0 = .066;
  LAB.tabs.push({
    nav: 'Measure power', title: 'Find the power of a pump', startLabel: 'Start the pump', table: true, tableTitle: 'Your trials', hold: 3,
    explain: 'The pump does work when it lifts water. Measure the mass of water, the height and the time. Then you can calculate the pump’s power.',
    params: [{ key: 'q', type: 'choice', label: 'Pump setting', def: 2, physical: true, options: [{ v: 1, label: 'Low' }, { v: 2, label: 'Medium' }, { v: 3, label: 'High' }] }, { key: 'm', type: 'range', label: 'Water to lift m (1 litre = 1 kg)', min: 2, max: 4, step: 1, fmt: v => v + ' kg', def: 4, physical: true }, { key: 'h', type: 'range', label: 'Height h', min: .4, max: 1, step: .1, dec: 1, unit: 'm', def: 1, physical: true }],
    reads: [{ k: 'm', label: 'Water lifted', c: 'cyan' }, { k: 'w', label: 'Work done', c: 'teal' }, { k: 't', label: 'Time' }, { k: 'p', label: 'Average power', c: 'net' }],
    steps: ['Set 4 kg, 1.0 m and medium. Start the pump and read the time.', 'Calculate the work, then divide it by the time.', 'Lower the tank to 0.5 m. The time changes. Does the power change?', 'Find the power of the low and high settings.'],
    remember: ['Work done to lift something: W = m × g × h, with g = 9.8 m/s².', 'Power of a lifting machine: P = m × g × h ÷ t.', 'At the same power, twice the height takes twice the time.'],
    auto: [{ set: { q: 2, m: 4, h: 1 }, say: '4 kg of water lifted by 1.0 m: 39.2 J of work.' }, { set: { q: 2, m: 4, h: .5 }, say: 'Half the height: half the work in half the time, so the same power.' }, { set: { q: 3, m: 4, h: 1 }, say: 'High setting: the same work in less time.' }],
    note: 'Real speed. h runs from the average water level in the lower tank to the outlet. Simplified: steady flow. Only the power that lifts the water is counted.',
    build() {
      const s = LAB.stage(); s.add('pump', 'frame', [X, 0, 0], { ct: true }); const up = s.add('pump', 'upper', [X, 1, 0]), imp = s.add('pump', 'impeller', [X + .02, .13, 0]), mon = s.display(.98, -.34, -.16, 1.08), mt = s.meter(.40, .08, 40, [['Work (J)', 0x00b894, 'teal']]);
      const wm = o => new T.MeshPhysicalMaterial(Object.assign({ color: 0x2b93d6, roughness: .04, clearcoat: 1, transparent: true, opacity: .62, depthWrite: false, side: T.DoubleSide }, o)), W = wm(), box = () => { const b = K.mesh(new T.BoxGeometry(.346, 1, .266).translate(0, .5, 0), W, null, false); b.renderOrder = 2; s.root.add(b); return b; }, lo = box(), hi = box(); lo.position.set(X - .36, L0, 0);
      const rise = K.mesh(new T.CylinderGeometry(.0128, .0128, 1, 28).translate(0, .5, 0), wm({ opacity: .8 }), null, false), gl = K.mesh(new T.CylinderGeometry(.0165, .0165, 1, 36, 1, true).translate(0, .5, 0), K.material('glass', 'pump'), null, false); rise.renderOrder = 2; gl.renderOrder = 4; s.root.add(rise, gl);
      const jet = K.mesh(new T.CylinderGeometry(1, 1, 1, 24, 18, true).translate(0, -.5, 0), wm({ opacity: .72 }), null, false), base = jet.geometry.attributes.position.array.slice(); jet.renderOrder = 5; jet.frustumCulled = false; s.root.add(jet);
      const bm = new T.MeshStandardMaterial({ color: 0xe6f6ff, roughness: .1, transparent: true, opacity: .75 }), bub = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), bm, 70), M = new T.Matrix4(); bub.frustumCulled = false; bub.renderOrder = 3; s.root.add(bub); let ph = 0, tk = 0, log = [];
      const hash = i => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
      Object.assign(s, {
        cam: LAB.view({ target: [-.03, .74, 0], h: 1.74, w: 2.95, wNarrow: 2.75 }), clear() { log = []; }, manual() { log = []; s.reset(); }, reset() { const { m, h, q } = s.P; s.E = m * LAB.G * h; s.T = s.E / PW[q]; s.g = LAB.run(m, s.T); s.tmax = T0 + s.T + .7; s.restart(); },
        sync() {
          const { m, h, q } = s.P, t = K.clamp(s.t - T0, 0, s.T), z = t >= s.T ? { s: m, v: 0 } : s.g.at(t), full = V0 / 1000 / AREA, mean = L0 + full - m / 2000 / AREA, out = mean + h; s.now = t; s.m = z.s; s.fl = z.v; s.w = s.E * z.s / m; s.out = out; s.mean = mean;
          up.position.y = out; imp.rotation.x = -ph; lo.scale.y = full - z.s / 1000 / AREA; const f0 = out - .199, d = z.s / 1000 / AREA; hi.position.set(X + .42, f0, 0); hi.scale.y = Math.max(d, 1e-4); hi.visible = d > 5e-4; s.lev = L0 + lo.scale.y;
          const y0 = .222, y1 = out - .045; gl.position.set(X + .02, y0, .075); gl.scale.y = y1 - y0; rise.position.set(X + .02, y0, .075); rise.scale.y = y1 - y0;
          /* the free jet speeds up as it falls, so it gets thinner */
          const on = z.v > .01, u0 = Math.max(.35, z.v / 1000 / (Math.PI * .0128 * .0128)), L = out - f0 - d; jet.visible = on; if (on) { const p = jet.geometry.attributes.position, R = Math.min(.0128, Math.sqrt(z.v / 1000 / (Math.PI * u0))); for (let i = 0; i < p.count; i++) { const v = -base[3 * i + 1], y = v * L, r = R * Math.sqrt(u0 / Math.sqrt(u0 * u0 + 19.6 * y)) * (1 + .10 * Math.sin(v * 21 - tk * 38 + base[3 * i] * 3) * v); p.setXYZ(i, base[3 * i] * r, -y, base[3 * i + 2] * r); } p.needsUpdate = true; jet.geometry.computeVertexNormals(); jet.position.set(X + .29, out, .075); }
          for (let i = 0; i < 70; i++) { const a = hash(i), b = hash(i + 90), c = hash(i + 200); if (i < 30) { const yy = y0 + ((a + ph * .022 / 1) % 1) * (y1 - y0); M.makeScale(.0014 + .0014 * b, .0014 + .0014 * b, .0014 + .0014 * b).setPosition(X + .02 + (b - .5) * .017, yy, .075 + (c - .5) * .017); } else { const u = (a + tk * (1.1 + b)) % 1, g = b * 6.283, r = .010 + .055 * u, k = on ? (.0016 + .0022 * c) * (1 - u) : 0; M.makeScale(k, k, k).setPosition(X + .29 + r * Math.cos(g), f0 + Math.max(.004, d - .035 * (1 - u) * c), .075 + r * Math.sin(g)); } bub.setMatrixAt(i, M); } bub.instanceMatrix.needsUpdate = true; mt.set([s.w]);
          mon.set([m, h, q, t.toFixed(2)].join(), g => { LAB.txt(g, 'P = m × g × h ÷ t', 590, 74, 62, C.T, 780); LAB.big(g, 300, 210, 'WATER LIFTED', F(s.m, 2) + ' kg', C.K); LAB.big(g, 880, 210, 'HEIGHT', F(h, 1) + ' m', C.T); LAB.big(g, 300, 410, 'WORK DONE', F(s.w, 1) + ' J', C.P); LAB.big(g, 880, 410, 'TIME', F(t, 2) + ' s', C.T); LAB.txt(g, s.done ? `Power = ${F(s.E, 1)} J ÷ ${F(s.T, 2)} s = ${LAB.W(PW[q])}` : 'Power = ?', 590, 620, 56, C.E, 800); });
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.now) + ' s',
        read() {
          const { m, h, q } = s.P, E = F(s.E, 1); return { r: { m: F(s.m, 2) + ' kg', w: F(s.w, 1) + ' J', t: F(s.now, 2) + ' s', p: s.done ? LAB.W(PW[q]) : '?' }, table: { head: ['m (kg)', 'h (m)', { t: 'W (J)', c: 'teal' }, 't (s)', { t: 'P (W)', c: 'net' }], rows: log.length ? log.map(r => { const e = r[1] * LAB.G * r[2]; return [F(r[1], 0), F(r[2], 1), F(e, 1), F(e / PW[r[0]], 2), F(PW[r[0]], 1)]; }) : [['–', '–', '–', '–', '–']] }, verdict: s.done ? ['equation rest', `P = ${E} J ÷ ${F(s.T, 2)} s = ${LAB.W(PW[q])}`, `The pump does ${PW[q]} J of work on the water each second.`] : s.t <= T0 ? ['equation', `W = ${m} × 9.8 × ${F(h, 1)} = ${E} J`, 'This is the work needed. Start the pump and read the time.'] : ['equation', 'P = m × g × h ÷ t', `The pump is lifting ${F(s.fl, 2)} kg of water each second.`] };
        },
        labels: [{ pr: 6, cls: 'gold', text: () => 'Pump', at: v => v.set(X + .19, .21, 0), lift: 12 }, { cls: 'cyan', pr: 7, text: () => `${F(s.m, 1)} kg lifted`, at: v => v.set(X + .46, s.out - .03, .14), lift: 26 }, { pr: 5, cls: 'teal', text: () => `h = ${F(s.P.h, 1)} m`, at: v => v.set(X + .02, (s.mean + s.out) / 2, .075), lift: 0 }, { pr: 4, text: 'Lower tank', at: v => v.set(X - .36, .27, .14), lift: 10 }, ...mt.labels]
      }); LAB.timed(s, () => { const { q, m, h } = s.P; if (s.done && LAB.app.mode === 'manual') LAB.trial(log, [q, m, h], (a, b) => a.join() === b.join()); }); const st = s.step; s.step = dt => { tk += dt; ph += dt * (s.fl || 0) * 34; st(dt); }; return s;
    }
  });
})();

/* ===== tabs/4-force and speed ===== */
/* A driven wheel turns a braked drum. At steady speed the driving force equals the braking force and P = F × v. */
(function () {
  const LAB = window.LAB, K = LAB.kit, F = LAB.fmt, C = LAB.C, X = -.50, M = 12, GRIP = 700, T0 = .4, DY = .245, WY = .735;
  LAB.tabs.push({
    nav: 'Force and speed', title: 'Power, force and speed', startLabel: 'Start the wheel', table: true, tableTitle: 'Same power, different load', hold: 1.2,
    explain: 'An electric wheel turns a heavy drum while a magnetic brake holds the drum back. It is like riding up a hill: a steeper hill needs a larger force, so the same power gives a lower speed.',
    params: [{ key: 'p', type: 'range', label: 'Motor power P', min: 100, max: 600, step: 50, fmt: v => v + ' W', def: 400 }, { key: 'f', type: 'range', label: 'Braking force F', min: 100, max: 400, step: 50, fmt: v => v + ' N', def: 100 }],
    reads: [{ k: 'v', label: 'Speed of the wheel rim v', c: 'cyan' }, { k: 'd', label: 'Driving force', c: 'cyan' }, { k: 'f', label: 'Braking force', c: 'amber' }, { k: 'p', label: 'F × v at the wheel', c: 'net' }],
    steps: ['Set 400 W and 100 N. Start the wheel and wait for a steady speed.', 'While it runs, raise the braking force to 200 N. What happens to the speed?', 'Now change the power to get the first speed back.', 'Multiply force by speed each time. What do you get?'],
    remember: ['At steady speed: P = F × v.', 'At the same power, twice the force means half the speed.', 'This is why a cyclist slows down on a hill at the same power.'],
    auto: [{ set: { p: 400, f: 100 }, say: '400 W against 100 N: the speed settles at 4 m/s.' }, { set: { p: 400, f: 200 }, say: 'Same power, twice the force: half the speed.' }, { set: { p: 400, f: 400 }, say: 'Four times the force: 1 m/s.' }, { set: { p: 600, f: 200 }, say: 'More power against 200 N: 3 m/s.' }],
    note: 'Real speed. Simplified: no other friction, no slipping. The moving parts act like a mass of 12 kg.',
    build() {
      const s = LAB.stage(); s.add('wheel', 'frame', [X, 0, 0], { ct: true }); const wh = s.add('wheel', 'wheel', [X, WY, 0]), dr = s.add('wheel', 'drum', [X, DY, 0]), cal = s.add('wheel', 'caliper', [X + .25, DY, .190]), mon = s.display(.96, -.34, -.16, 1.08), mt = s.meter(.44, .12, 600, [['Power (W)', 0xff9500, 'gold']]), aD = LAB.arrow(s.root, 0x1f7dff), aF = LAB.arrow(s.root, 0xe0263c); let v = 0, x = 0, D = 0;
      Object.assign(s, {
        cam: LAB.view({ target: [-.02, .66, 0], h: 1.56, w: 2.85, wNarrow: 2.7 }), restart() { s.t = 0; s.done = false; }, reset() { v = 0; x = 0; D = 0; s.restart(); }, manual() { s.reset(); },
        step(dt) { s.t += dt; if (s.t < T0) return; const n = Math.ceil(dt / .001), h = dt / n; for (let i = 0; i < n; i++) { D = Math.min(GRIP, s.P.p / Math.max(v, 1e-6)); v = Math.max(0, v + (D - s.P.f) / M * h); x += v * h; } s.done = s.t > (LAB.app.mode === 'auto' ? 5.5 : 3600); },
        sync() {
          const { p, f } = s.P; s.v = v; s.vs = p / f; s.D = v > 0 ? Math.min(GRIP, p / v) : 0; s.B = v > 0 ? f : 0; s.st = v > 0 && Math.abs(s.D - f) < f * .012; s.pw = s.D * v; wh.rotation.z = -x / .31; dr.rotation.z = x / .18; cal.position.x = X + .215 - .055 * (f - 100) / 300;
          const k = .0013; aD.put(X - .06, DY + .197, .115, Math.min(.50, s.D * k + .03), -1); aF.put(X + .06, DY + .197, .115, s.B * k + .03, 1); aD.visible = aF.visible = v > 0; mt.set([s.pw]);
          mon.set([p, f, v.toFixed(2)].join(), g => { const c = []; for (let q = Math.max(60, p / 6.6); q <= 420; q += 5) c.push([q, p / q]); LAB.graph(g, 125, 110, 640, 460, { title: `Steady speed (m/s) at ${p} W`, xl: 'force (N)', x1: 420, xs: 100, y1: 7, ys: 1, lines: [{ p: c, c: C.E }], dots: [[f, v, '#fff', 16]] }); LAB.big(g, 980, 110, 'FORCE', F(f, 0) + ' N', C.H); LAB.big(g, 980, 310, 'SPEED', F(v, 1) + ' m/s', C.K); LAB.big(g, 980, 510, 'F × v', s.v > 0 ? F(f * v, 0) + ' W' : '0 W', C.E); });
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.t - T0) + ' s',
        read() {
          const { p, f } = s.P, vs = F(p / f, 2); return { r: { v: F(s.v, 2) + ' m/s', d: F(s.D, 0) + ' N', f: F(s.B, 0) + ' N', p: F(s.pw, 0) + ' W' }, table: { head: ['Force F (N)', { t: 'Speed v (m/s)', c: 'cyan' }, { t: 'F × v (W)', c: 'net' }], rows: [100, 200, 300, 400].map(q => [F(q, 0), F(p / q, 2), F(p, 0)]) }, verdict: s.v === 0 ? ['equation', 'P = F × v', `Predict the steady speed: v = ${p} W ÷ ${f} N.`] : s.st ? ['equation rest', `${f} N × ${vs} m/s = ${p} W`, 'The speed is steady: the driving force equals the braking force.'] : ['equation', s.D > f ? 'Speeding up' : 'Slowing down', s.D > f ? 'The driving force is larger than the braking force. As the speed rises, the driving force falls.' : 'The braking force is larger than the driving force. As the speed falls, the driving force rises.'] };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => s.v > 0 ? `${F(s.v, 1)} m/s` : 'Electric wheel', at: q => q.set(X, 1.05, 0), lift: 10 }, { cls: 'cyan', pr: 6, text: () => s.v > 0 ? `Driving force ${F(s.D, 0)} N` : '', at: q => q.set(X - .24, DY + .197, .12), lift: 14 }, { cls: 'amber', pr: 6, text: () => s.v > 0 ? `Braking force ${s.P.f} N` : '', at: q => q.set(X + .26, DY + .197, .12), lift: 14 }, { pr: 4, text: 'Magnetic brake', at: q => q.set(X + .27, .18, .23), lift: -34 }, { pr: 3, text: () => s.v > 0 ? '' : 'Heavy drum', at: q => q.set(X, .30, .2), lift: 0 }, ...mt.labels]
      }); s.t = 0; s.done = false; return s;
    }
  });
})();

/* ===== tabs/5-power rating and kWh ===== */
/* Three appliances with different power ratings run for chosen times. E = P × t in kilowatt-hours. */
(function () {
  const LAB = window.LAB, K = LAB.kit, T = THREE, F = LAB.fmt, C = LAB.C, X = -.62, T0 = .4, D = [{ k: 'b', n: 'LED bulb', p: 10, x: -.68, c: C.E }, { k: 'f', n: 'Fan', p: 50, x: 0, c: C.K }, { k: 'h', n: 'Heater', p: 1000, x: .68, c: C.H }], kwh = e => F(e, 2) + ' kWh', hr = v => v + ' h';
  LAB.tabs.push({
    nav: 'Power at home', title: 'Power rating and energy used', startLabel: 'Switch on', table: true, tableTitle: 'Energy account', hold: 3,
    explain: 'The power rating of an appliance tells you how much electrical energy it uses each second. Energy used depends on both the power and the time.',
    params: D.map((d, i) => ({ key: d.k, type: 'range', label: `${d.n} (${d.p} W): time on`, min: 0, max: 10, step: 1, fmt: hr, def: [10, 8, 1][i], physical: true })),
    reads: [{ k: 'b', label: 'LED bulb', c: 'net' }, { k: 'f', label: 'Fan', c: 'cyan' }, { k: 'h', label: 'Heater', c: 'amber' }, { k: 't', label: 'Total energy used' }],
    steps: ['Switch on the bulb for 10 h, the fan for 8 h and the heater for 1 h.', 'Which appliance used the most energy? Was it on the longest?', 'Set the heater to 2 h. How does its energy change?', 'For how many hours could the bulb run on the energy the heater uses in 1 h?'],
    remember: ['Energy = power × time: E = P × t.', '1 kilowatt-hour (kWh) is the energy used by 1000 W in 1 hour.', '1 kWh = 1000 W × 3600 s = 3 600 000 J = 3.6 MJ.', 'The kilowatt-hour is a unit of energy, not of power.'],
    auto: [{ set: { b: 10, f: 8, h: 1 }, say: 'The heater runs for only 1 hour, yet it uses the most energy.' }, { set: { b: 10, f: 10, h: 3 }, say: 'Three times the time: three times the energy for the heater.' }, { set: { b: 10, f: 2, h: 0 }, say: '10 W for 10 h and 50 W for 2 h: equal energy.' }],
    note: 'Time runs fast: 1 second shows 1 hour. The fan is drawn at a slower, visible speed. Power ratings are typical values.',
    build() {
      const s = LAB.stage(); s.add('apps', 'bench', [X, 0, 0], { ct: true }); const scr = D.map(() => K.screen(660, 140, 1.1)), bulb = new T.MeshStandardMaterial({ color: 0xe9e6df, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: .35 }), hot = new T.MeshStandardMaterial({ color: 0x8d8478, emissive: 0xff4a12, emissiveIntensity: 0, roughness: .4 });
      ['bulb', 'fan', 'heater'].forEach((n, i) => s.add('apps', n, [X + D[i].x, .42, 0], { swap: { devscreen: scr[i], bulbglow: bulb, hotbar: hot } })); const bl = s.add('apps', 'blades', [X, .68, .02]), la = new T.PointLight(0xffcf90, 0, 1.6, 2), lh = new T.PointLight(0xff5a22, 0, 1.4, 2); la.position.set(X - .68, .70, .18); lh.position.set(X + .68, .62, .42); s.root.add(la, lh); const mon = s.display(1.02, -.36, -.16, 1.05); let a = 0, w = 0, heat = 0;
      Object.assign(s, {
        cam: LAB.view({ target: [-.14, .72, 0], h: 1.56, w: 3.3, wNarrow: 3.2 }), reset() { s.tmax = T0 + Math.max(.6, s.P.b, s.P.f, s.P.h) + .6; w = heat = 0; s.restart(); },
        sync() {
          const t = Math.max(0, s.t - T0); s.h = Math.min(t, Math.max(s.P.b, s.P.f, s.P.h)); s.q = D.map(d => { const on = Math.min(t, s.P[d.k]); return { on, e: d.p * on / 1000, run: t > 0 && t < s.P[d.k] && !s.done }; }); s.tot = s.q.reduce((x, q) => x + q.e, 0); const [b, f, h] = s.q; bulb.emissiveIntensity = b.run ? 2.6 : 0; la.intensity = b.run ? 1.0 : 0; hot.emissiveIntensity = 8 * heat; lh.intensity = 1.2 * heat; bl.rotation.z = -a;
          D.forEach((d, i) => { const q = s.q[i], x = F(q.on, 1), e = kwh(q.e); scr[i].set(x + e + q.run, (g, W, H) => { LAB.txt(g, d.p + ' W', 110, H / 2 + 3, 62, C.T, 800); LAB.txt(g, x + ' h', 305, H / 2 + 3, 58, q.run ? '#7fe0a0' : C.M, 750); LAB.txt(g, e, 525, H / 2 + 3, 58, d.c, 800); }); });
          const mx = [1, 2, 5, 10].find(v => v >= Math.max(...D.map(d => d.p * s.P[d.k] / 1000)) - 1e-9);
          mon.set([s.h.toFixed(2), s.tot.toFixed(3), mx].join(), g => { const x = 130, y = 110, Wd = 640, H = 460; LAB.txt(g, 'Energy used (kWh)', 90, 66, 38, C.T, 700, 'left'); for (let i = 0; i <= 5; i++) { const q = y + H - i / 5 * H; g.fillStyle = i ? 'rgba(150,190,205,.20)' : 'rgba(190,220,230,.7)'; g.fillRect(x, q - 1, Wd, i ? 2 : 3); LAB.txt(g, F(mx * i / 5, mx < 5 ? 1 : 0), x - 14, q, 32, C.M, 600, 'right'); } D.forEach((d, i) => { const h2 = s.q[i].e / mx * H, X0 = x + Wd / 3 * (i + .5); g.fillStyle = d.c; g.fillRect(X0 - 55, y + H - h2, 110, h2); LAB.txt(g, F(s.q[i].e, 2), X0, y + H - h2 - 24, 36, d.c, 750); LAB.txt(g, d.n, X0, y + H + 36, 34, C.T, 650); }); LAB.big(g, 975, 110, 'TIME', F(s.h, 1) + ' h', C.T); LAB.big(g, 975, 310, 'TOTAL', F(s.tot, 2), C.E); LAB.txt(g, 'kWh', 975, 440, 40, C.E, 700); LAB.big(g, 975, 520, 'IN JOULES', F(s.tot * 3.6, 1) + ' MJ', C.P); });
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 'hour ' + F(s.h),
        read() {
          const e = D.map(d => d.p * s.P[d.k] / 1000), mx = Math.max(...e), tot = e.reduce((x, y) => x + y, 0), top = D.filter((d, i) => mx > 0 && Math.abs(e[i] - mx) < 1e-9).map(d => d.n), lon = D.reduce((x, d) => s.P[d.k] > s.P[x.k] ? d : x);
          return { r: { b: kwh(s.q[0].e), f: kwh(s.q[1].e), h: kwh(s.q[2].e), t: kwh(s.tot) }, table: { head: ['Appliance', 'P (W)', 't (h)', { t: 'E = P × t (kWh)', c: 'net' }], rows: D.map((d, i) => [d.n, F(d.p, 0), F(s.q[i].on, 1), F(s.q[i].e, 2)]) }, verdict: s.done ? ['equation rest', `Total: ${kwh(tot)} = ${F(tot * 3.6, 2)} MJ`, mx === 0 ? 'Nothing was switched on, so no energy was used.' : top.length > 1 ? `These used the most energy, ${F(mx, 2)} kWh each: ${top.map(n => n === 'LED bulb' ? n : n.toLowerCase()).join(', ')}.` : `The ${top[0] === 'LED bulb' ? 'LED bulb' : top[0].toLowerCase()} used the most energy.${lon.n !== top[0] && s.P[lon.k] > s.P[D[e.indexOf(mx)].k] ? ' It was not on the longest, but its power is much higher.' : ''}`] : s.t <= T0 ? ['equation', 'E = P × t', 'Predict: which appliance will use the most energy?'] : ['equation', `${F(s.q.reduce((x, q, i) => x + (q.run ? D[i].p : 0), 0), 0)} W in use now`, 'Each appliance adds energy to the total at a rate given by its power.'] };
        },
        labels: D.map((d, i) => ({ cls: ['gold', 'cyan', 'amber'][i], pr: 6, text: `${d.n} ${d.p} W`, at: v => v.set(X + d.x, [.72, .86, .83][i], 0), lift: 10 }))
      }); LAB.timed(s); const st = s.step; s.step = dt => { const run = s.q && s.q[1].run, h = s.q && s.q[2].run; w += ((run ? 15 : 0) - w) * Math.min(1, dt * 3); a += w * dt; heat += ((h ? 1 : 0) - heat) * Math.min(1, dt * 3.5); st(dt); }; return s;
    }
  });
})();

/* ===== tabs/6-challenge ===== */
/* Five missions with one hoist: P = W ÷ t, P = F × v and E = P × t. */
(function () {
  const LAB = window.LAB, K = LAB.kit, F = LAB.fmt, C = LAB.C, X = -.55, T0 = .4, got = new Set();
  const MIS = {
    1: { n: 'On time', q: 'Lift 10 kg by 1.0 m in 2.0 s. Set the motor power.', fix: { m: 10 }, T: 2, use: ['p'], eff: 'W = 10 × 9.8 × 1.0 = 98 J. P = 98 J ÷ 2.0 s = 49 W.' },
    2: { n: 'Right load', q: 'The motor gives 49 W. Choose the load that rises 1.0 m in 4.0 s.', fix: { p: 49 }, T: 4, use: ['m'], eff: 'W = 49 W × 4.0 s = 196 J. m = 196 ÷ (9.8 × 1.0) = 20 kg.' },
    3: { n: 'Mystery load', q: 'The motor gives 49 W. Lift the sealed load by 1.0 m, read the time, and find its mass.', fix: { p: 49, m: 15 }, ans: 15, use: ['am'], tol: .1, eff: 'W = 49 W × 3.0 s = 147 J. m = 147 ÷ (9.8 × 1.0) = 15 kg.' },
    4: { n: 'How fast?', q: 'A 98 W motor lifts 20 kg. What is the average speed of the load?', fix: { p: 98, m: 20 }, ans: .5, use: ['av'], tol: .01, eff: 'F = 20 × 9.8 = 196 N. v = P ÷ F = 98 ÷ 196 = 0.50 m/s.' },
    5: { n: 'Energy for a day', q: 'In a factory, a 500 W hoist motor runs for 4 hours a day. How much energy does it use, in kWh?', fix: { p: 60, m: 10 }, ans: 2, use: ['ae'], tol: .01, eff: 'E = 0.5 kW × 4 h = 2 kWh. That is 7.2 MJ.' }
  }, ANS = { 3: 'am', 4: 'av', 5: 'ae' };
  LAB.tabs.push({
    nav: 'Challenge', title: 'Use what you know about power', startLabel: 'Start the hoist', pips: 5, hold: 2.8, explain: 'You control the hoist. Work out the answer first, then test it.',
    params: [{ key: 'q', type: 'choice', label: 'Mission', def: 1, physical: true, options: [1, 2, 3, 4, 5].map(v => ({ v, label: String(v) })) }, { key: 'p', type: 'range', label: 'Motor power P', min: 15, max: 100, step: 1, fmt: v => v + ' W', def: 30, physical: true, show: s => s.M().use.includes('p') }, { key: 'm', type: 'range', label: 'Load m', min: 5, max: 20, step: 5, fmt: v => v + ' kg', def: 5, physical: true, show: s => s.M().use.includes('m') }, { key: 'am', type: 'range', label: 'Your answer: mass', min: 5, max: 20, step: 1, fmt: v => v + ' kg', def: 5, show: s => s.P.q === 3 }, { key: 'av', type: 'range', label: 'Your answer: speed', min: .1, max: 1, step: .05, dec: 2, unit: 'm/s', def: .1, show: s => s.P.q === 4 }, { key: 'ae', type: 'range', label: 'Your answer: energy', min: .5, max: 5, step: .5, dec: 1, unit: 'kWh', def: .5, show: s => s.P.q === 5 }, { key: 'chk', type: 'pad', label: 'Check', show: s => !!s.M().ans, options: [{ v: 'check', label: 'Check my answer' }] }, { key: 'go', type: 'pad', label: 'Continue', options: [{ v: 'next', label: 'Next mission' }] }],
    reads: [{ k: 'w', label: 'Work done so far', c: 'teal' }, { k: 't', label: 'Time' }, { k: 'p', label: 'Motor power', c: 'net' }, { k: 'g', label: 'Target' }],
    steps: ['Read the mission.', 'Choose the right relation from the box below.', 'Set your value and start the hoist.', 'In missions 3 to 5, set your answer and check it.'],
    remember: ['P = W ÷ t and W = m × g × h.', 'P = F × v at steady speed.', 'E = P × t. Use kW and hours to get kWh.'],
    auto: [{ set: { q: 1, p: 30 }, say: '30 W is too little: the lift takes longer than 2 s.' }, { set: { q: 1, p: 49 }, say: '49 W is right: 98 J in 2.0 s.' }, { set: { q: 3 }, say: 'Can you find the mass from the time?' }, { set: { q: 4 }, say: 'Can you find the speed from the power?' }],
    note: 'Real speed. Every lift is 1.0 m. Simplified: light hook and cable, no friction. Power means average useful power.',
    build() {
      const s = LAB.stage(); s.M = () => MIS[s.P.q]; const lab = K.screen(264, 216, 1.1), ho = s.hoist(X, 0, lab), mon = s.display(.62, -.26, -.14, 1.15), mt = s.meter(-1.18, .05, 200, [['Work (J)', 0x00b894, 'teal']]); lab.set('q', (g, W, H) => LAB.txt(g, '? kg', W / 2, H / 2 + 3, 82, '#ffd27a', 800));
      const val = k => s.M().fix[k] === undefined ? s.P[k] : s.M().fix[k], hid = () => s.P.q === 3 && s.res !== true, spd = () => s.P.q === 4 && s.res !== true;
      Object.assign(s, {
        passed: () => got, cam: LAB.view({ target: [-.12, .82, 0], w: 2.9, wNarrow: 2.6 }), reset() { s.res = null; s.m = val('m'); s.p = val('p'); s.E = s.m * LAB.G; s.T = s.E / s.p; s.g = LAB.run(1, s.T); s.tmax = T0 + s.T + .4; s.restart(); }, fresh() { Object.assign(s.P, { p: 15, m: 5, am: 5, av: .1, ae: .5 }); s.reset(); }, manual() { s.fresh(); }, onParam(k) { if (k === 'q') s.fresh(); if (k[0] === 'a') s.res = null; },
        action(k, a) { if (a === 'next') { s.P.q = s.P.q % 5 + 1; s.fresh(); return 'stop'; } if (s.P.q === 3 && !s.done) { s.res = 'run'; return; } s.res = Math.abs(s.P[ANS[s.P.q]] - s.M().ans) < s.M().tol; if (s.res) got.add(s.P.q); },
        sync() {
          const t = K.clamp(s.t - T0, 0, s.T), z = t >= s.T ? { s: 1 } : s.g.at(t), M = s.M(); s.now = t; s.y = z.s; s.w = s.E * z.s; s.up = t >= s.T - 1e-6; ho.set(s.m, s.y, hid()); mt.set([hid() ? 0 : s.w]); const ti = spd() ? '?' : F(t, 2) + ' s';
          mon.set([s.P.q, s.p, s.m, t.toFixed(2), s.res].join(), (g, W) => { LAB.txt(g, `Mission ${s.P.q}: ${M.n}`, W / 2, 64, 54, C.T, 780); LAB.big(g, W * .25, 190, 'MOTOR POWER', F(s.p, 0) + ' W', C.E); LAB.big(g, W * .75, 190, 'LOAD', hid() ? '? kg' : s.m + ' kg', C.T); LAB.big(g, W * .25, 400, 'WORK DONE', hid() ? '? J' : F(s.w, 0) + ' J', C.P); LAB.big(g, W * .75, 400, 'TIME', ti, C.K); if (s.res === true) LAB.txt(g, 'CORRECT', W / 2, 620, 66, '#7fe0a0', 800); });
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : spd() ? 'lifting' : 't = ' + F(s.now, 2) + ' s',
        read() {
          const m = s.M(), q = s.P.q; let w = ['equation', `Mission ${q}: ${m.n}`, m.q]; const T = F(s.T, 2);
          if (s.res === true) w = ['equation rest', `Mission ${q} complete`, m.eff]; else if (s.res === 'run') w = ['equation', 'Start the hoist first', 'You need the time of the lift to find the mass.'];
          else if (s.res === false) w = ['equation', 'Not yet', q === 1 ? `The lift took ${T} s. It should take 2.00 s. Use ${s.T > 2 ? 'more' : 'less'} power.` : q === 2 ? `The lift took ${T} s. It should take 4.00 s. Use a ${s.T > 4 ? 'lighter' : 'heavier'} load.` : q === 3 ? 'Find the work first: W = P × t. Then use m = W ÷ (g × h).' : q === 4 ? 'The force equals the weight, m × g. Then use v = P ÷ F.' : 'Change 500 W to kilowatts, then multiply by the hours.'];
          else if (q === 3 && s.done) w = ['equation', `P = 49 W, t = ${T} s`, 'Set your answer for the mass, then check it.'];
          return { r: { w: hid() ? '?' : F(s.w, 0) + ' J', t: spd() ? '?' : F(s.now, 2) + ' s', p: F(s.p, 0) + ' W', g: { 1: '2.00 s', 2: '4.00 s', 3: 'find m', 4: 'find v', 5: 'find E' }[q] }, verdict: w };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => hid() ? 'Load ? kg' : `Load ${s.m} kg`, at: v => v.set(X, .07 + s.y + .19, .12), lift: 10 }, { cls: 'gold', pr: 6, text: () => `Motor ${s.p} W`, at: v => v.set(X + .20, 1.58, 0), lift: 8 }, { pr: 3, text: () => s.t > T0 ? '' : 'Lift 1.0 m', at: v => v.set(X - .19, .72, -.07), lift: 0 }, ...mt.labels]
      }); LAB.timed(s, () => { const m = s.M(); if (s.done && m.T && s.res === null) { s.res = Math.abs(s.T - m.T) < .025; if (s.res && LAB.app.mode === 'manual') got.add(s.P.q); } }); return s;
    }
  });
})();
/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['race', 'bright', 'pump', 'speed', 'homeuse', 'challenge'];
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
    const ac = el('div', 'action'); ac.append(btn('play', 'Start', 'primary', A.play), btn('reset', 'Reset', '', A.reset), btn('mAuto', 'Auto', '', () => setMode('auto')), btn('mManual', 'Manual', '', () => setMode('manual'))); c.append(ac);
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
    set($('play'), A.playing ? 'Pause' : s.done && A.mode === 'manual' ? 'Run again' : s.t > 0 ? 'Resume' : A.mode === 'manual' && t.startLabel || 'Start');
    $('mAuto').setAttribute('aria-pressed', A.mode === 'auto'); $('mManual').setAttribute('aria-pressed', A.mode === 'manual');
    set($('caption'), A.mode === 'auto' ? t.auto[A.sc].say : '');
  }
  const refresh = () => { A.sim.sync(); E.dirty = true; syncUI(); };

  /* ---------- modes ---------- */
  /* Cross-fade between demos: a picture of the last frame fades out over the new one, so the view never goes dark. */
  const veilOff = () => { const v = $('veil'); v.style.transition = 'none'; v.style.opacity = 0; };
  function veil(fn) {
    if (reduced.matches) { fn(); return; } const v = $('veil'), g = $('gl'); let c = v.firstChild; if (!c) { c = el('canvas'); v.append(c); }
    E.render(); c.width = g.width; c.height = g.height; c.getContext('2d').drawImage(g, 0, 0); v.style.transition = 'none'; v.style.opacity = 1; void v.offsetWidth; fn(); E.render(); v.style.transition = ''; v.style.opacity = 0;
  }
  function scenario(i) { const s = A.sim; A.sc = i % A.tab.auto.length; A.hold = 0; Object.assign(s.P, A.tab.auto[A.sc].set); s.reset(); s.snap && s.snap(); refresh(); }
  function setMode(m) { if (A.mode === m) return; A.mode = m; A.hold = 0; if (m === 'auto') { A.playing = true; scenario(0); } else { A.playing = false; A.sim.manual && A.sim.manual(); } refresh(); }
  function user(q, v) { // any use of a control hands over to Manual mode
    const s = A.sim; if (A.mode === 'auto') { A.mode = 'manual'; A.playing = false; s.manual && s.manual(); }
    if (q.type === 'time') { A.playing = false; s.seek(v); } else if (q.type === 'action' || q.type === 'pad') { const r = s.action(q.key, v); if (r === 'play') A.playing = true; if (r === 'stop') A.playing = false; } else { s.P[q.key] = v; if (q.physical) { if (s.done) A.playing = false; s.reset(); } s.onParam && s.onParam(q.key); }
    refresh();
  }
  A.play = () => { const s = A.sim; if (!A.playing && A.mode === 'manual' && s.ready && !s.ready()) { s.nudge = true; refresh(); return; } if (A.playing) A.playing = false; else { if (s.done) { if (A.mode === 'auto') scenario(A.sc + 1); else s.reset(); } A.playing = true; } refresh(); };
  A.reset = () => { A.hold = 0; A.playing = false; if (A.mode === 'auto') scenario(0); else { A.sim.reset(); A.sim.clear && A.sim.clear(); } refresh(); };

  /* ---------- tabs ---------- */
  A.select = i => {
    if (i === A.i) return;
    $('msg').hidden = true; A.i = i; A.tab = LAB.tabs[i];
    [...$('tabs').children].forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    let c = A.cache.find(x => x.i === i);
    if (!c) { const P = {}; A.tab.params.forEach(q => { if (q.def !== undefined) P[q.key] = q.def; }); const sim = A.tab.build(P); sim.P = P; c = { i, sim }; }
    A.cache = A.cache.filter(x => x.i !== i); A.cache.push(c); while (A.cache.length > 3) E.disposeSim(A.cache.shift().sim); // keep at most three scenes in memory
    A.sim = c.sim; A.mode = 'auto'; A.playing = !reduced.matches; buildPanel();
    set($('note'), A.tab.note || ''); veilOff(); E.setSim(A.sim); scenario(0); E.render(); $('live').textContent = A.tab.title; const tb = $('tab-' + i), nv = $('tabs'); nv.scrollLeft = tb.offsetLeft - (nv.clientWidth - tb.offsetWidth) / 2;
  };

  /* ---------- loop ---------- */
  A.tick = dt => {
    const s = A.sim; if (!s) return;
    if (A.playing) {
      if (!s.done) { s.step(dt * (s.rate ? s.rate() : 1)); s.sync(); E.dirty = true; }
      if (s.done) { if (A.mode === 'manual') { A.playing = false; syncUI(); } else { A.hold += dt; if (A.hold > (A.tab.hold || 2.4)) (A.tab.noVeil ? f => f() : veil)(() => { if (A.mode === 'auto' && A.playing) scenario(A.sc + 1); }); } }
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
  async function start() {
    [...$('tabs').children].forEach((b, i) => b.addEventListener('click', () => A.select(i)));
    $('tabs').addEventListener('keydown', e => { const n = LAB.tabs.length, d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; let i = d ? (A.i + d + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1; if (i < 0) return; e.preventDefault(); A.select(i); $('tabs').children[i].focus(); });
    try { E.init($('gl'), $('stage'), $('labels')); } catch (err) { console.warn(err); const m = $('msg'); m.hidden = false; m.textContent = 'This lab needs WebGL to draw in 3D. Turn on hardware acceleration in your browser settings, or open the lab in a recent version of Chrome, Edge, Firefox or Safari.'; return; }
    const m = $('msg'); m.hidden = false; m.textContent = 'Setting up the power station…';
    try { const Q = window.LAB_ASSETS; await Promise.all([K.loadImages(Q.machines.img), K.loadImages(Q.hall.img)]); LAB.makePrints(); } catch (err) { console.warn(err); m.textContent = 'The laboratory could not be loaded. Keep the assets folder next to index.html.'; return; }
    m.hidden = true;
    $('zin').onclick = () => E.zoom(.8); $('zout').onclick = () => E.zoom(1.25); $('home').onclick = () => E.home();
    $('gl').addEventListener('keydown', e => { const f = { ArrowLeft: () => E.orbit(-.12, 0), ArrowRight: () => E.orbit(.12, 0), ArrowUp: () => E.orbit(0, -.08), ArrowDown: () => E.orbit(0, .08), '+': () => E.zoom(.8), '=': () => E.zoom(.8), '-': () => E.zoom(1.25), '0': () => E.home(), ' ': A.play }[e.key]; if (f) { e.preventDefault(); f(); } });
    new IntersectionObserver(x => { visible = x[x.length - 1].isIntersecting; E.dirty = true; }).observe($('stage'));
    document.addEventListener('visibilitychange', () => { E.dirty = true; });
    A.select(0); A.ready = true; requestAnimationFrame(frame);
  }
  start();
})();

