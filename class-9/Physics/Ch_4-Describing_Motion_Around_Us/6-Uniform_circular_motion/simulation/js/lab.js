/* Uniform circular motion lab. Needs three.js r128 (three.min.js). Includes three.js r128 example add-ons (MIT). */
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

/* ===== data/land ===== */
/* Coastlines from Natural Earth 1:110m (public domain), in steps of 0.2 degrees. */
window.LAB.LAND = "-298 -400 -1 -3 -2 -2 -10 1 -11 -1 -7 2 -2 2 11 0 11 -1 3 2 3 2 5 -2,-796 -397 -10 -1 -6 2 -3 1 0 1 -4 1 3 2 10 -1 5 -1 4 -2 1 -2,-226 -390 6 -2 3 -3 0 -3 0 -2 -7 -2 -9 -1 -9 -1 -10 -1 -12 0 -7 2 1 2 11 1 4 2 3 2 2 2 3 2 4 2 2 0 8 1 7 -1,-606 -368 6 0 6 1 -2 -2 -5 -1 -7 0 -5 2 1 1 6 -1,-628 -367 8 -2 -3 0 -7 0 -6 2 3 1 5 -1,-495 -360 6 0 5 0 3 -3 -4 1 -6 0 -6 0 -7 -1 -5 1 -3 3 3 0 7 0 7 -1,-342 -355 0 -2 -1 -2 -1 -2 -6 -1 -5 -1 -7 1 3 2 -6 -1 -6 -1 -4 2 0 2 5 2 4 0 6 0 1 3 0 1 0 4 3 3 5 1 2 -2 2 -2 2 -2 1 -3 2 -2,-900 -424 5 3 9 -1 2 0 1 1 2 0 1 1 0 -1 1 0 7 -2 6 2 2 1 14 1 5 -2 2 0 8 -2 14 -1 11 -2 20 -1 14 2 21 -1 12 -2 14 1 13 2 2 2 -20 0 -16 2 -5 1 -13 2 1 2 2 2 2 2 -1 2 -9 1 -3 2 -8 1 12 0 12 1 7 -2 9 2 8 2 4 1 -2 2 -6 2 -8 1 -10 1 -9 0 -10 1 -3 2 -6 1 -4 2 -2 6 3 -1 4 -2 8 1 8 1 4 -2 8 0 7 1 6 1 6 2 7 1 0 1 -1 2 1 2 6 1 3 -2 8 1 6 2 7 0 7 0 6 1 6 1 6 1 4 0 3 0 8 0 6 0 7 0 7 0 7 0 7 -1 7 1 7 0 8 -1 6 1 6 1 6 1 6 -1 6 1 5 1 4 -1 1 -2 4 -2 5 2 6 -2 6 -1 6 -1 7 0 7 1 7 0 7 -1 7 -1 2 3 -3 1 -2 2 -7 0 -3 2 -1 2 -1 4 3 -1 7 0 6 0 6 -1 5 -1 3 -2 6 0 7 1 7 1 6 0 5 -1 7 0 4 4 4 -2 6 -1 6 1 4 -2 7 -1 6 0 6 -1 4 2 2 1 5 -2 6 1 5 -1 4 -2 7 1 5 1 5 1 6 1 7 0 6 1 5 1 3 2 1 2 0 2 -2 2 -2 2 -1 2 -1 1 -1 2 1 2 2 2 2 2 1 2 -1 2 -1 2 3 3 2 1 4 2 3 2 4 1 2 2 3 2 3 1 5 0 3 2 3 1 5 0 3 1 3 2 4 1 3 -2 -2 -1 -5 -2 -2 -1 -4 1 -4 -1 -3 -1 -4 -1 -3 -1 0 -2 0 -2 2 -2 -3 -1 -5 -1 -2 -1 -3 -2 -4 -2 0 -2 1 -2 3 -1 4 -2 4 -1 2 -2 1 -2 2 -2 2 -2 1 -1 1 -5 2 -2 0 -2 2 -2 -1 -2 -3 -3 -3 -1 -6 -1 -3 -2 -3 -1 -7 -2 -7 -1 -6 -1 -7 -1 -4 -2 -8 0 -9 0 -8 -1 -8 0 1 -2 8 0 6 -2 3 -2 -6 -1 -8 0 -8 -1 0 -2 0 -2 6 -2 1 -1 6 -2 11 -1 9 -1 7 -2 9 -2 12 0 13 -2 8 -1 10 -2 4 -2 3 -2 6 2 8 1 9 2 10 1 9 1 13 0 12 0 10 -1 3 2 7 1 13 0 10 1 9 1 10 1 12 1 7 1 -3 2 -2 2 0 2 -10 0 -10 -1 -10 0 -2 2 1 3 2 1 8 2 8 1 6 1 6 2 5 2 6 1 7 0 4 1 7 0 8 0 6 1 6 2 5 1 7 1 5 2 4 2 2 1 -5 2 1 2 4 1 5 1 5 1 6 2 3 2 3 2 4 2 5 -1 3 -1 6 0 0 1 3 2 5 0 1 -2 6 0 7 1 6 0 6 0 2 -2 5 1 5 1 6 1 6 1 5 1 5 1 5 1 3 2 3 -2 6 1 3 -2 3 -2 6 1 2 2 5 1 7 0 2 -2 4 2 5 0 6 1 5 0 6 -1 5 0 3 -2 3 -1 5 0 6 1 6 0 5 0 5 0 6 1 4 1 5 1 5 1 4 1 3 3 2 1 6 0 2 -2 4 -1 5 0 4 -2 3 -1 5 1 2 2 5 1 5 2 5 1 6 1 3 1 5 1 4 1 4 -1 5 2 3 2 5 -1 4 2 1 1 4 2 4 1 5 1 5 0 4 0 5 -1 4 -1 0 -2 5 -2 3 -1 6 -1 3 -1 4 -2 5 0 4 1 4 2 5 -1 5 -1 5 0 4 -1 5 0 5 -5 -1 -1 0 -2 -5 -2 -4 -2 1 -1 5 0 0 -2 -3 -2 -2 -2 4 -2 5 0 6 1 3 2 2 1 2 2 3 1 2 2 2 3 3 0 6 0 5 1 5 1 3 2 1 2 4 1 4 2 5 1 2 1 3 1 4 1 5 -1 4 1 5 1 6 -1 3 2 3 3 2 -1 2 -3 4 -1 5 0 5 0 5 0 5 0 3 0 4 0 4 -1 4 1 6 0 4 0 6 0 3 1 2 2 4 1 6 4 3 -1 4 -1 4 -2 6 -3 5 0 4 0 6 1 5 1 4 1 4 1 5 1 4 1 4 -1 2 -2 4 -1 6 0 3 -2 6 -1 6 0 5 0 4 2 4 1 4 1 5 -1 5 -1 5 1 4 0 4 0 5 -1 5 1 5 1 5 0 6 0 4 1 5 0 1 2 0 2 3 -1 1 -2 2 -2 2 -2 4 -1 6 1 7 0 4 0 7 0 4 0 7 0 5 -1 4 -1 -1 -2 3 -1 6 -2 5 -1 7 -1 6 -1 6 0 5 0 3 1 5 -1 4 -2 4 -1 6 0 6 -1 2 -2 6 -1 4 -2 5 -1 6 0 6 0 6 0 6 0 5 -1 5 -1 6 -1 3 -1 -1 -2 -2 -2 -2 -2 -2 -2 -3 -2 -6 -1 -3 -2 -7 -1 -2 -2 -3 -2 -4 -1 -2 -2 -1 -2 -1 -2 0 -2 3 -2 1 -2 3 -2 9 -1 2 -2 -9 -1 -8 -1 -9 0 -4 -3 -1 -2 -2 -2 -3 -2 7 -1 2 -2 4 -2 7 -2 6 -2 8 -1 11 -2 3 -2 14 -1 1 -1 4 -1 14 1 11 -1 9 -2 0 -26 -1800 0,-339 -269 7 -3 7 -1 -3 -3 -4 0 -3 2 -1 -3 -5 -1 -5 1 -4 1 -5 1 -6 3 -5 2 -7 6 4 -1 7 -4 6 -1 3 2 2 3 4 2 4 0 2 -3 2 -3,-293 -255 4 -3 -1 -2 -7 -1 -2 2 -4 -2 -3 2 6 3 4 -2 3 3,351 -249 -7 0 0 3 0 2 1 1 3 -2 5 0 0 -1 -2 -3,727 -204 5 -2 3 1 3 1 3 0 1 -6 -2 -2 0 -4 -2 1 -4 -3 -1 0 -3 0 -3 5 -1 3 -2 4 0 2 3 0,865 -205 1 -2 4 2 1 -2 0 -2 -2 -2 -3 -4 -2 -2 1 -2 -3 0 -5 -2 -1 -3 -3 -6 -4 -2 -2 -1 -5 0 -3 2 -6 0 0 2 2 3 7 5 3 1 3 2 5 3 3 2 2 4 2 1 0 3 4 3 1 -3,873 -181 4 -5 0 3 2 -1 1 -4 4 -1 3 -1 3 2 3 0 -2 -5 -1 -3 -4 0 -1 -1 0 -2 -1 -1 -1 -3 -3 -3 -4 -2 -1 1 -2 1 3 4 -2 2 -5 2 0 2 4 2 1 4 -1 3 -2 3 1 1 -3 2 -4 5 -2 3 2 1 3 -3 4 -1 1 -5,836 -111 -2 -1 -3 1 -4 3 -3 2 -3 4 -1 1 2 0 3 -1 2 -2 2 -1 4 -3 3 -3,892 -87 2 -1 -1 -3 -3 0 -3 0 -1 2 2 2 3 -1 1 1,-900 -83 -3 -1 -3 -1 -1 2 2 1 2 0 3 2 1 0 -1 -3,839 -82 -1 -1 -2 2 0 2 3 -3,836 -75 0 -4 -1 1 -1 0 -1 1 0 4 3 -2,250 -68 1 -6 1 -2 0 -3 -1 -1 -2 3 -1 -2 1 -3 0 -2 -2 -2 0 -4 -2 -6 -2 -6 -3 -10 -2 -7 -3 -6 -4 -1 -4 -2 -3 1 -4 2 -1 3 -1 4 -1 4 -1 4 1 3 2 1 0 2 3 4 0 3 -1 2 -1 3 0 5 2 3 0 3 3 0 3 1 1 1 3 0 2 3 5 3 1 3 -1 2 2 -1 3 4 0 3 2 2 2 -2 1 -2 1 -4,718 -69 2 -4 3 2 1 -2 3 -2 -1 -2 1 -4 1 -3 1 -1 2 -4 -1 -2 2 -4 5 -2 4 -3 3 -2 0 -1 2 -3 2 -6 2 1 2 -2 2 1 1 -5 3 -3 2 -2 4 -4 2 -4 0 -3 -1 -3 3 -5 0 -4 -1 -2 -2 -5 0 -3 -1 -3 -2 -5 -3 -2 -2 -4 -2 -3 -1 -4 -2 -2 -2 -4 0 -4 0 -1 -3 -2 -5 0 -5 -2 -2 -2 -3 -2 -5 2 -3 1 1 3 -3 -1 -4 -4 -4 1 -3 1 -3 0 -5 2 -3 3 -1 4 -1 2 -3 2 -4 1 1 2 -1 4 -2 -3 -5 -1 3 2 1 3 1 3 0 4 -4 -5 -3 -1 -2 -4 -4 2 0 2 -3 4 -3 2 1 1 -6 3 -4 0 -4 3 -9 -1 -7 -2 -5 -1 -5 0 -6 -3 -4 -1 -1 -2 -2 -2 -4 -1 -3 0 -5 1 -3 -1 -4 0 -3 -3 -1 1 -2 -2 -3 -1 -4 0 -3 0 -5 3 -3 1 0 3 3 1 1 1 -1 1 1 4 -1 3 -2 5 -1 3 0 3 -2 3 0 1 -2 2 -1 4 -3 4 0 2 2 -2 -2 5 3 -2 1 -1 0 2 -2 4 -1 2 -1 1 1 3 1 1 0 3 0 3 2 3 0 -4 2 4 4 2 3 2 4 1 2 1 1 -1 4 2 3 1 1 1 1 0 3 0 5 2 3 2 1 2 3 3 0 2 1 3 3 4 2 -4 2 1 -1 2 1 2 2 -1 1 4 3 3 1 2 2 0 0 2 3 -1 0 2 2 0 2 1 4 -2 3 -3 3 0 3 -1 -1 3 2 4 3 1 -1 1 2 3 3 2 3 -1 4 1 0 3 -4 2 3 0 3 -1 3 -2 4 -1 1 0 3 -1 3 1 2 0 1 1 3 -3 -2 -2 -1 -2 -2 -1 0 -2 -1 -2 -2 -3 0 -1 4 -3 4 -1 3 -2 4 -3 1 0 3 -1 0 -2 5 -2 3 2 1 3 1 2 1 3 2 4 -1 2 0 2 0 3 0 3 1 1 -1 2 2 3 1 2 0 2 2 2 1 -3 0 -3 2 -1 0 -2 2 -2 0 -3 0 -2,811 -52 1 -2 -3 0 -2 3 3 -1 1 0,604 -51 -3 0 -6 3 5 1 2 -1 2 -2 0 -1,804 -49 -2 0 -3 0 -1 1 1 2 3 -1 1 -1 1 -1,808 -48 0 -1 -4 4 -1 3 2 0 1 -4 2 -2,622 -51 -4 -1 -1 1 1 2 2 3 5 2 0 1 5 1 3 0 2 1 2 -1 -2 -1 -5 -3 -5 -1 -3 -4,589 -40 2 -2 3 1 2 -3 -6 -1 -4 0 -2 0 1 3 3 0 1 2,615 -40 -1 -3 -8 -2 -6 1 0 2 4 1 3 -2 3 1 5 2,799 -42 1 -1 -4 2 -3 2 -2 2 1 0 2 -1 4 -2 1 -2,788 -37 -1 0 -2 1 -3 2 1 1 3 -2 2 -2,543 -34 10 0 1 2 9 -3 2 -3 7 -1 7 -3 -6 -2 -6 2 -4 0 -5 0 -5 1 -6 2 -4 1 -2 -1 -9 2 -1 2 -4 1 3 5 6 -1 4 -2 2 0 1 -2,674 -31 -3 -3 0 3 0 2 1 2 2 -2 0 -2,779 -34 -1 -1 -2 2 -2 3 -1 4 0 1 1 -2 1 -1 3 -3 2 -2 -1 -1,760 -27 -3 -1 0 -1 -3 -1 -3 -2 -2 0 -5 2 -2 1 0 2 4 -1 3 0 1 3 1 0 0 -3 3 1 1 1 3 2 0 3 3 0 1 -1 0 -2 -2 -3,636 -17 -2 -2 -3 1 -1 2 5 0 1 -1,652 -15 2 -4 -4 2 -4 0 -3 0 -3 0 1 3 6 0 5 -1,766 -22 -2 -2 -1 3 -1 2 -2 2 -3 2 -4 1 2 2 2 -2 2 -1 2 -1 2 -2 2 -2 1 -2,671 -6 1 -8 5 -3 4 5 6 3 5 0 4 -1 4 -2 5 -1 9 -3 9 -3 3 -3 3 -2 1 -3 8 -3 1 -3 -4 -1 1 -3 4 -3 4 -6 3 1 -1 -3 4 0 -1 -1 5 -2 -1 -2 -3 0 -1 1 -4 1 -5 0 -4 4 -3 2 -3 5 -6 2 -5 -2 -3 -1 1 -4 -4 -2 -3 1 -5 0 -4 5 -5 1 -2 -2 -6 0 2 4 3 1 -1 6 -2 4 -10 4 -4 1 -8 4 -1 -2 -2 -1 -1 2 0 2 -4 3 5 2 4 0 -1 1 -7 0 -2 3 -4 1 -2 2 6 2 3 1 8 -2 1 -2,626 7 -4 -5 -4 -1 -4 1 -9 0 -4 -1 -1 -4 5 -4 2 2 10 2 -1 -2 -2 0 -2 -3 -4 -2 4 -6 -1 -2 5 -5 0 -4 -3 -1 -2 2 3 4 -5 -2 -2 1 1 2 -4 3 1 5 -3 -2 0 -5 0 -8 -3 0 -2 1 1 5 -1 5 -2 0 -1 3 2 3 1 4 2 8 1 2 4 4 4 -2 7 -1 5 1 5 3 1 -1,643 6 0 -5 -2 1 -1 -3 2 -3 -2 0 -2 3 -1 6 1 4 2 2 0 -3 3 0 0 -2,529 -29 -5 0 -5 4 -6 4 -2 3 -4 4 -2 4 -4 7 -5 4 -1 4 -2 4 -5 3 -2 5 -4 2 -5 6 -1 2 4 0 7 -1 5 -5 4 -3 2 -2 5 -6 5 0 4 -3 3 -4 4 -2 -2 -5 3 -1 2 0 1 -4 1 -3 4 0 3 -3 -2 -7 0 -7,589 9 6 -4 -6 -1 -2 -3 1 -5 -5 -3 0 -5 -2 -8 -1 2 -6 -3 -2 4 -3 0 -3 1 -6 -1 -1 2 -4 0 -4 0 -1 7 -2 1 -3 5 0 4 0 5 3 3 4 -2 4 1 1 4 2 1 6 2 4 3 2 4 2 2 4 2 4 4 3 4 2 0 2 -3 0 -2 4 -1 4 -2 0 -2 -4 0 1 -3 -4 -1 -2 -5 3 -5 -1 -2,632 42 0 -3 1 -3 -2 -5 -2 5 -2 -2 1 -4 -1 -2 -6 3 -1 3 1 3 -3 2 -2 -2 -2 0 -4 -3 0 2 2 4 3 2 2 1 2 -2 4 2 1 2 3 0 0 4 4 -3 1 -2 0 -2,406 31 -4 -1 -3 4 -1 7 3 8 3 -3 3 -3 2 -5 -1 -6 -2 -1,-305 51 -4 -1 -1 0 2 2 0 2 2 0 2 0 -1 -3,620 51 -2 -1 -1 -3 -2 -2 -3 4 1 1 1 1 1 3 2 1 0 -4 3 5 0 -5,593 47 -7 -5 2 3 4 3 3 4 3 5 0 -4 -3 -3 -2 -3,609 59 3 -1 4 0 0 -2 -3 -2 -3 -2 0 3 0 2 -1 2,628 61 1 -6 -4 2 0 -2 1 -3 -2 -1 0 3 -2 0 0 3 2 0 0 2 -3 4 5 0 2 -2,608 65 -2 -4 -2 3 -2 3 4 0 2 -2,607 93 3 -2 1 1 1 -1 -1 -2 2 -4 -2 -4 -3 -1 0 -4 1 -4 2 -1 3 1 6 -3 -1 -3 2 -1 -1 -2 -4 2 -1 3 -2 -2 -3 3 -4 -1 -3 1 0 2 2 2 -2 1 0 -2 -3 3 0 2 -1 5 2 -2 1 8 2 5 3 0,-328 91 -1 -1 -4 0 -3 0 0 2 1 1 4 0 2 -1 1 -1,-385 89 -1 0 -3 0 -3 2 1 1 2 1 1 -1 4 0 2 -1 1 -2 -4 0,-363 99 4 0 1 0 4 0 3 -1 1 0 1 -2 3 1 0 -2 2 0 2 -2 -1 -2 -3 1 -2 0 -2 0 -1 -1 -2 0 0 1 -2 -1 -2 -3 -1 1 -1 1 -3 1 -2 0 -3 0 -3 -1 -2 2 0 1 5 0 4 -1 1 1 -2 3 0 1 -3 1 1 2 3 -1,552 93 -5 -2 -4 2 0 4 3 2 5 2 3 -1 1 -2 -2 -2 -1 -3,-778 95 -2 0 0 2 0 2 1 1 -1 1 1 0 2 -1 1 0 1 -1 1 -1 0 -1 -2 -1 -2 -1,-780 103 -2 0 -1 1 -1 0 0 1 1 0 2 0 1 -1 0 -1,-784 106 0 -1 -3 0 1 1 2 0,-788 107 -1 -1 -2 1 0 1 1 1 0 -1 2 -1,-797 110 0 -1 -2 1 0 1 1 0 1 0 0 -1,-398 114 2 -2 4 1 2 -2 4 -3 3 -2 2 0 3 -1 0 -1 3 -1 4 -2 0 -1 -4 0 -3 -1 -4 1 -7 -1 4 3 -2 1 -4 1 -1 1 -2 3 -2 0 -5 1 -2 1 -6 1 -2 1 2 1 -5 0 -3 -2 -3 0 0 -1 -3 -1 -2 0 3 2 1 2 2 1 3 1 3 0 2 1 4 0 4 0 5 -2,-388 119 -1 0 -1 2 -2 2 1 3 2 0 1 -4 0 -3,606 114 -2 -4 -3 4 0 4 2 5 4 3 3 -1 -1 -3 -3 -8,-389 133 -6 -1 0 2 2 0 4 0 0 -1,-385 133 -1 -4 -1 1 0 3 -2 2 4 -2,673 171 1 -2 -3 -3 -2 2 -3 -2 -1 -2 -3 1 0 2 3 3 2 0 3 2 3 -1,173 178 -4 -2 1 -1 -5 -2 -3 1 -1 2 3 0 1 1 3 0 5 1,119 179 2 -2 4 0 4 0 0 -1 2 1 0 -2 -7 0 -6 1 1 3,78 191 -2 -4 1 -1 -1 -3 -4 2 -3 1 -7 2 1 3 6 -1 5 1 4 0,46 206 3 -3 -1 -7 -2 0 -2 -1 -2 1 0 6 -1 3 3 -1 2 2,705 186 -2 -4 1 -3 -3 -3 -6 -3 -9 0 -7 -6 -3 2 -1 4 -8 -1 -6 -2 -6 -1 5 -3 -3 -9 -4 -2 -2 2 1 5 -3 1 -2 3 5 2 2 3 5 3 4 3 10 2 5 -1 6 9 3 -3 7 5 3 2 3 6 -1 6 3 3 5 1 3 -7 -1 -4 -4 -5 0 -5,48 211 -2 -4 -2 1 -1 3 1 2 3 2 1 -4,720 221 3 -1 4 2 1 -6 -8 -1 -4 -5 -8 3 -3 -5 -5 0 -1 5 3 4 5 0 1 7 2 4 6 -5 4 -2,-318 233 3 -1 5 0 -3 -2 -1 0 -7 2 -1 2 2 1 2 -2,-309 246 -2 -1 -7 2 -5 2 2 1 7 -1 5 -3,-618 243 -2 -1 -8 2 -2 2 -4 2 -1 1 -5 1 -2 3 0 1 5 -1 4 -1 4 -1 2 -1 2 -3 5 -2 2 -2,-281 253 -3 -4 3 2 4 -1 -2 -2 4 -1 3 1 5 -2 -2 -3 4 0 0 -2 2 -3 -2 -5 -3 0 -3 1 1 4 -1 1 -6 -5 -3 1 4 2 -5 1 -6 0 -9 0 -1 1 3 2 -2 2 4 3 5 8 3 2 5 2 2 0 -1 -1 -3 -4,-664 270 5 1 -1 -6 4 -4 -2 0 -3 2 -2 2 -2 2 -1 2 0 2 2 -1,718 254 5 -9 -7 2 -3 -8 5 -5 0 -3 -4 3 -4 -4 0 4 0 5 0 5 1 4 0 7 -3 5 0 7 5 2 -2 2 2 1 2 -3 1 -5 0 -5 2 -5,-34 261 -9 -3 -7 1 4 5 -2 5 6 4 4 3 4 0 6 -3 -3 -4 1 -3 -4 -5,63 278 -3 -4 -5 3 0 2 7 2 1 -3,-765 286 -5 -2 -3 1 0 2 4 2 3 1 3 0 2 -2 -4 -2,-15 293 -5 -5 5 0 5 0 -1 -4 -5 -4 6 0 4 -7 4 -1 3 -5 1 -2 6 -1 0 -4 -3 -1 2 -3 -4 -2 -7 0 -8 -2 -3 1 -3 -2 -5 1 -3 -2 -3 1 7 5 5 1 -8 1 -1 2 5 2 -3 2 1 3 8 0 0 3 -3 3 -6 1 -1 1 1 3 -1 1 -3 -2 0 4 -3 3 2 5 4 4 4 0 6 0,-828 300 -3 -1 -3 1 -3 1 5 1 4 -1 0 -1,-396 311 -2 -3 -2 1 -2 1 2 2 2 0 2 -1,-409 314 -6 -3 -4 0 -1 1 4 3 7 0 0 -1,-859 319 3 -1 4 0 4 -1 5 -1 -1 0 -4 -1 -3 1 -2 1 -5 0 -1 0 0 2,-426 328 1 -2 3 1 3 -1 5 -2 6 -2 0 -2 4 0 3 -1 -4 -2 -8 1 -3 3 -4 -3 -8 -3 -1 3 -7 0 4 2 1 4 2 5 3 -1,-73 332 -1 -3 6 -3 -7 -4 -14 -4 -4 -1 -7 1 -14 2 5 2 -11 2 9 1 0 2 -11 1 4 3 7 1 8 -3 8 2 6 -1 8 3 8 -1,-379 336 -6 -1 -1 3 2 3 5 0 3 -1 0 -2 0 -1 -3 -1,-900 345 12 -4 13 -5 0 -3 3 -1 -1 3 14 0 10 -5 -5 -2 -9 -1 0 -5 -2 -1 -4 0 -4 2 -7 2 -1 2 -5 1 -6 -1 -3 2 2 2 -6 -2 2 -2 -3 -2 -6 -2 -7 0 5 -3 3 -4 2 -1 0 -2 -1 -1 -9 1 -14 -4 -5 -1 -7 -3 -8 -3 -1 -3 -7 4 -14 -4 -2 2 -5 -2 -6 0 -2 -3 -6 -5 0 -2 6 -1 -1 -7 -4 0 -2 -5 2 -2 -9 -2 -2 -6 -7 -1 -2 -5 -7 -5 -2 3 -2 8 -3 11 3 7 4 3 0 2 8 1 9 7 8 5 9 4 4 7 -6 -1 -3 -4 -12 -5 -4 6 -13 -2 -13 -8 4 -3 -11 -2 -8 0 1 4 -8 0 -6 -2 -16 1 -16 -2 -16 -10 -19 -11 8 -1 2 -3 5 -1 3 2 6 0 7 -6 0 -4 -4 -5 0 -6 -3 -8 -7 -7 -2 -3 -7 -6 -6 -6 -4 -3 -6 -3 -3 0 -4 2 -6 -3 -1 -2 -2 0 -2 -1 -2 -2 1 -4 -3 -1 -1 -1 -2 -1 -3 -1 -2 -1 0 -2 -1 -1 2 -1 3 -2 4 -6 1 -3 0 -6 -2 -3 -4 -1 -4 -2 -5 0 0 3 1 3 -2 6 3 0 -3 5 -3 1 0 -1 -2 -1 0 1 -1 1 -1 1 1 2 1 0 0 1 1 3 0 1 -3 0 -3 2 -7 -2 -3 -2 -6 -2 3 3 -1 2 4 3 -3 3 -4 -2 -6 -4 -3 -3 -5 0 -2 -2 2 -4 4 -1 1 -2 4 -1 5 3 5 -2 3 0 1 -2 -7 -2 -3 -2 -5 -3 -2 -3 5 -3 2 -5 3 -5 4 -4 -1 -3 -3 -2 2 -2 2 -2 0 -4 -2 -4 -2 0 -4 -6 -4 -6 -5 -6 -7 -5 -7 -4 -5 -1 -3 -2 -2 2 -3 -3 -7 -2 -5 -1 -2 -5 -3 -1 -1 4 1 2 -6 2 -3 -1 -6 -5 -5 -4 -1 -4 4 -5 5 -7 4 -3 3 -4 3 -9 -1 -9 -4 -3 -6 -3 -4 -4 -6 -5 -2 3 1 4 -3 2 -5 1 -2 3 -2 5 -5 2 -4 0 1 4 -5 0 0 -5 -3 -8 -1 -4 0 -4 3 0 2 -5 1 -4 3 -3 3 0 3 -3 1 0 3 -3 2 -4 0 -3 0 -2 0 -2 1 -3 1 -1 2 -5 0 -2 -3 0 -5 4 -6 4 -1 2 -3 4 0 4 -2 3 1 3 -2 2 -2 2 0 3 -3 3 -2 2 -1 -3 -1 3 0 3 2 5 -1 3 2 4 -2 3 1 6 -2 2 -2 6 -1 7 -2 4 -3 -3 -6 -3 -3 0 -3 1 2 6 -1 5 -4 6 0 2 -3 0 -3 4 -2 3 0 3 -1 2 -2 3 -5 0 1 -2 -2 -3 -2 1 0 -1 -2 1 -2 0 -1 -2 -3 1 -6 -2 0 -3 -3 -3 -7 -4 -5 -5 -4 -4 -5 -3 0 -2 -3 -1 -4 -2 -2 -1 -2 -3 1 -7 0 -4 -2 -5 0 -8 -2 0 -3 -4 2 -2 -5 -1 -1 -4 -2 -1 -5 5 -2 6 -2 6 -2 2 -3 5 -1 6 -1 3 -4 7 -2 10 -2 6 0 6 -1 5 -7 -3 -4 0 -6 6 2 2 -1 2 -6 4 -4 2 -1 3 -4 4 -9 -1 -8 0 -8 -1 -9 2 -5 1 -6 1 -2 6 -3 1 -3 -1 -5 -3 -7 2 -5 4 -4 1 -4 5 -3 7 -3 -1 -3 2 -2 -2 -3 0 1 -2 -1 -1 2 -4 2 -5 3 -1 0 -1 4 -3 0 -2 0 -1 0 -2 2 -1 0 -2 1 -1 0 3 1 3 1 1 2 -2 0 -3 -1 -3 1 -2 1 0 0 -1 4 1 4 0 3 0 3 3 4 3 3 3 2 2 0 -3 -1 0 1 -4 2 -4 3 -2 4 0 3 -1 2 -3 1 -2 2 0 0 -1 -2 -3 -1 -2 -2 -1 -2 -4 -2 0 -1 -1 -1 -2 1 -4 -1 0 -2 0 -3 -2 0 -3 -2 -1 -3 0 -2 -1 0 -2 -2 -1 -3 0 -3 -1 -2 -1 -4 -1 -1 -2 0 -2 -5 -2 -8 -2 -5 -4 -2 0 -1 0 -3 -2 -3 -1 -5 0 -1 -1 -1 -1 -1 0 -1 -2 -3 1 -1 -1 -4 0 -1 3 0 3 -1 1 -1 4 -1 2 1 0 0 3 0 1 0 2 -1 2 -1 1 -1 2 -2 2 -3 4 -1 4 -4 4 -2 1 -3 4 -1 4 0 3 -3 5 -2 2 -3 1 -1 3 0 1 -1 3 -2 1 -2 4 -3 4 -2 3 -3 0 1 3 0 2 1 2 0 1 -2 -3 -1 -3 -1 -3 -1 -1 -2 2 -2 2 -4 7 2 -5 3 -6 4 -7 1 -3 2 -3 4 -5 -1 -1 1 -3 5 -5 1 -1 2 -5 -1 -1 1 -5 1 -6 2 -1 3 -2 3 -6 1 -4 3 -3 7 -5 3 -2 2 -3 2 -2 2 -2 2 -1 -1 -2 -2 -1 2 -2 1 -1 1 -2 3 -2 2 0 5 1 5 1 5 2 2 0 2 1 3 0 1 0 3 1 2 0 3 2 2 0 0 -1 -1 -3 0 -3 -1 -2 -1 -5 -3 -6 -3 -6 -4 -7 -4 -6 -6 -7 -5 -4 -8 -5 -4 -4 -6 -6 -1 -2 -1 -1 -4 -2 -1 -2 -2 -1 0 -3 -2 -2 -1 -4 -2 -1 -2 -7 0 -2 3 -2 0 -1 -1 -4 0 -1 0 -2 2 -4 2 -4 2 -2 0 -2 0 -5 1 -4 0 -8 1 -2 -2 -4 -2 -4 -3 -3 -4 -2 -6 -2 -6 -5 -2 -1 -3 -4 -2 -1 0 -3 2 -4 1 -3 0 -2 1 1 0 -5 -1 -3 1 -1 -1 -2 -2 -1 -4 -2 -6 -3 -2 -2 0 -2 2 0 -1 -3 -1 -3 -1 -5 -1 -2 -3 -2 -1 -1 -2 -3 -2 -2 -3 -4 -5 -5 -4 -3 -4 -2 -5 -2 -2 0 -1 -2 -3 1 -3 -1 -5 1 -3 -1 -2 1 -5 -2 -5 -1 -3 -2 -2 0 -2 2 -2 0 -2 2 0 -1 -1 2 0 3 -1 3 1 1 0 4 -3 4 -3 5 -3 6 -4 4 -2 4 -1 4 -1 4 -2 8 0 6 -1 2 -2 3 -2 4 -3 6 -1 3 -4 5 0 3 -1 4 1 4 2 5 0 2 2 4 1 2 3 4 1 2 1 4 -1 2 -1 2 -1 3 -2 3 1 1 1 2 -1 5 -1 3 -3 4 1 1 -1 1 -1 4 -5 5 -5 5 -3 4 -3 5 0 2 1 2 1 3 1 4 0 1 1 5 1 4 -2 4 -2 1 -1 2 -2 0 1 2 -6 -2 -2 0 -2 -1 -4 0 -2 3 -2 4 -3 3 -4 0 -5 0 -4 0 -4 -1 -8 -3 -2 -2 -5 -1 -4 1 -3 0 -3 1 -3 0 -6 -1 -4 -1 -5 -2 -1 0 -1 0 -5 2 -5 4 -4 3 -3 3 -2 0 -3 2 -3 3 -1 2 0 4 -2 2 -2 2 -2 1 -1 1 0 2 -1 1 -2 1 -2 2 -2 1 -2 1 0 1 -1 1 0 1 -1 4 0 2 -2 4 -2 2 2 1 2 3 2 3 -1 2 2 3 0 5 0 4 -1 3 1 2 -2 3 -2 2 0 2 0 2 2 2 2 2 -1 2 2 4 3 3 2 1 1 3 0 2 2 3 3 2 3 5 3 2 5 1 4 3 2 1 4 5 -1 6 2 4 0 3 4 3 5 2 3 3 4 5 1 3 4 0 3 -2 5 0 5 -1 2 0 5 3 5 0 4 3 4 1 9 1 8 0 3 0 4 2 6 0 2 -2 3 1 6 2 3 -1 0 -2 4 1 1 0 -3 -3 0 -2 2 -2 -1 -4 -3 -2 1 -3 2 0 2 -3 1 0 6 -2 2 0 5 0 6 -3 3 -4 4 -1 7 -2 5 -3 3 2 2 2 -1 4 2 2 3 3 4 0 6 -1 2 -2 2 0 2 -1 5 0 1 -2 6 0 5 -1 5 -2 3 -1 3 2 2 1 5 1 3 -1 2 -2 1 1 4 -1 4 0 2 1 2 2 -1 0 2 2 1 4 0 1 1 0 1 5 3 3 0 4 1 2 -2 2 2 2 -3 0 -4 1 -4 -3 -7 0 -4 2 -6 0 -1 -2 -4 0 -4 2 -6 0 -3 5 -3 3 2 4 -3 2 5 5 8 0 2 4 10 -1 6 4 6 1 8 0 9 -3 7 -2 6 1 4 -1 6 3 1 2 -2 3 -3 2 -2 1 -2 1 -7 4 -5 2 -5 3 4 1 4 4 -3 2 8 2 0 1 -5 0 -4 -1 -3 -2 -5 0 -4 -2 0 -3 3 -1 5 0 -1 -1 -6 -1 -7 -3 -2 1 1 2 -6 2 1 1 5 1 -2 1 -7 2 -1 2 -4 -1 -2 -3 -4 -4 0 -1 -2 -1 -2 1 -1 -6 -3 -3 -2 -3 2 -3 1 -2 4 -1 -1 -2 -6 0 -2 -2 -4 -2 -2 2 0 1 -3 0 -2 1 -6 -2 3 -2 -3 -1 -2 0 -3 2 -1 -1 1 -3 3 -2 -2 -1 3 -2 2 -2 0 -3 -4 2 1 -3 -3 0 2 -5 -4 0 -4 2 -2 4 0 4 -2 2 -3 3 0 1 -1 0 0 2 -3 1 0 3 0 3 1 2 -1 0 -1 1 -2 1 -2 1 -4 2 -3 2 -5 2 -4 3 1 1 -2 2 0 1 -4 1 -1 -2 -2 2 0 1 1 0 1 1 -4 1 -4 -2 0 -3 -1 -1 2 -3 5 -2 2 -4 6 -4 4 0 1 -1 -2 -1 5 -2 4 -2 4 -2 0 -1 -1 -2 -2 2 -5 1 -2 -3 4 -2 -1 -2 -2 -1 -2 -4 -3 0 0 1 1 3 2 1 -2 3 -2 2 -2 1 -1 2 -4 1 -2 2 -4 0 -3 3 -5 3 -3 3 -2 5 -2 0 -5 2 -2 -1 -3 -2 -2 -1 -4 -2 -10 1 -7 -2 -1 -3 0 -3 -5 -3 -6 -1 0 -2 -3 -2 -2 -4 2 -3 -3 -3 -1 -3 -4 -1 -4 -4 -6 0 -5 0 -3 -1 -2 -2 -2 0 -2 2 -2 3 -4 0 -2 -1 -3 1 -2 -1 0 4 0 3 -2 1 -2 2 1 3 2 2 0 2 1 3 0 2 -1 2 0 1 0 4 -2 2 7 4 6 -1 7 0 5 -1 4 0 8 0 3 3 1 10 -5 5 -4 3 -7 2 -1 3 7 2 8 -2 -2 6 5 -2 12 4 1 4 5 1 4 1 2 1 5 7 6 3 5 -1 1 1 4 1 1 -1 3 2 -1 2 0 3 -2 3 -1 5 1 1 2 2 4 0 2 1 4 2 0 -3 -2 -2 1 -1 3 -1 -2 -2 -1 1 -4 -4 2 -2 0 -2 5 -1 0 -2 5 1 3 1 5 -2 3 -1 3 1 8 3 6 1 5 -1 0 -1 5 0 1 2 7 2 -1 4 0 4 3 3 5 2 4 -4 4 0 1 4 0 3 -2 -1 -3 2 0 3 6 1 6 1 6 -1 5 0 6 3 -6 3 -9 -1 -9 -2 -8 -1 -3 3 -4 2 1 5 -3 4 3 3 4 3 12 6 3 1 -1 2 -6 2 -9 -1 -5 -4 1 -3 -8 -4 -10 -4 -3 -7 3 -4 5 -3 -5 -5 -5 -1 -2 -9 -3 -4 -6 0 -3 -4 -5 0 -2 5 -4 5 -4 7 -3 3 -10 -5 -7 -2 -7 3 -1 5 -2 12 5 3 13 4 10 5 9 7 12 10 8 4 14 6 11 2 8 0 8 4 9 0 9 1 15 -4 -6 -1 6 -3 5 2 8 -3 14 -2 18 -5 4 -3 1 -3 -6 -3 -8 -1 -22 4 -4 -1 8 -3 1 -8 6 -1 4 -2 1 3 -3 2 3 2 12 -3 4 1 -3 3 11 5 5 0 5 -2 3 4 -5 3 3 3 -4 3 14 -2 3 -3 -6 0 0 -3 4 -2 7 1 2 4 10 2 18 4 3 0 -5 -3 7 -1 3 2 10 0 7 2 6 -3 5 4 -5 3 3 1 15 -1 6 -2 19 -6 3 3 -5 3 0 1 -6 0 1 3 -2 4 -1 1 10 5 3 4 4 1 13 -1 1 -3 -5 -4 3 -2 2 -3 -1 -7 5 -3 -2 -3 -10 -7 6 -1 2 2 6 1 1 2 4 3 -3 3 3 3 -6 0 -1 3 4 5 -6 4 8 4 -1 3 3 0 2 -3 -2 -4 6 -1 -2 3 8 2 10 1 9 -3 -4 4 0 5 8 1 12 0 11 1 -4 2 6 4 6 0 9 2 14 1 1 1 13 1 4 -1 12 2 9 0 1 2 5 2 12 2 8 -1 -6 -1 11 -1 1 -3 5 2 14 0 12 -3 4 -2 -2 -2 -5 -2 -13 -3 -4 -1 6 -1 8 -1 4 1 3 -3 2 1 8 1 16 -1 1 -2 21 -1 0 4 11 -1 8 0 8 -3 2 -3 -3 -2 7 -4 7 -2 5 5 8 -2 9 1 9 -1 4 1 8 -1 -3 5 6 2 46 -3 4 -3 13 -4 20 1 10 -1 4 -2 0 -3 6 -2 6 1 9 0 10 -1 9 1 9 -5 6 2 -4 3 2 2 16 -1 11 0 14 -2 7 -2,246 206 2 -3 2 0 2 -2 -4 0 -1 -4 -1 -2 -2 -1 0 -2 2 -4 5 -1 3 -3 7 0 8 1 1 1 -1 4 0 5 -3 1 1 4 -4 0 2 4 4 -1 5 2 -4 3 -1 3 -4 -2 -1 -3 -1 3 -1 1 1 2 0 2 -6 2 -3 4 -2 1 0 2 4 0 1 3 4 1 4 -1 1 5 -1 3 -5 0 -4 1 -6 -2 -4 -1 -3 -3 -5 -1 -5 -5 5 -5 -1 -3 6 -6 3 -3,-478 346 -3 -2 -7 1 -4 0 -7 2 4 2 4 2 5 -2 3 -1 2 -1 3 -1,-900 358 0 -4 -5 0 -1 1 6 3,-900 358 1 0 4 0 7 -2 -5 -2 -7 0 0 4,-453 347 0 -5 7 4 6 -3 -2 -4 5 -3 5 4 4 4 0 5 7 0 8 -1 7 -2 0 -3 -4 -2 4 -3 -1 -2 -10 -4 -7 -1 -5 2 -1 -3 -5 -4 -2 -2 -5 -4 -8 0 -4 -2 0 -3 -6 -1 -6 -4 -5 -6 -2 -3 0 -6 7 -1 2 -5 3 -4 7 1 9 -2 5 -2 3 -2 7 -1 5 -2 8 -1 6 0 -1 -5 1 -5 4 -5 7 -5 4 2 3 5 -3 8 -3 2 8 3 6 3 2 4 0 3 -4 4 -6 4 6 5 -2 5 -2 8 4 1 9 -2 5 0 4 1 4 -1 7 -3 1 -2 9 -1 0 -4 2 -6 4 -1 4 -3 7 3 5 5 3 3 4 -5 6 -6 6 -6 -2 -3 7 -3 4 -3 8 -1 3 -2 2 -4 4 -1 2 -2 1 -5 -4 -2 -4 -2 -8 -2 -6 -4 -9 -1 -10 1 -8 0 -5 0 -4 -3 -7 -3 -7 -6 -6 -5 5 1 8 6 10 5 8 0 4 -2 -5 -4 2 -5 2 -4 6 -2 8 0 5 6 1 -4 3 -1 -6 -4 -11 -3 -5 -2 -6 -3 -4 0 0 4 9 4 -8 0 -6 0 1 -2 -5 -2 -5 -2 -6 -2 -2 -3 -1 -1 0 -2 2 -3 2 0 -1 2 2 -1 -1 -2 -3 -1 -3 0 -3 0 -2 -1 -3 0 -5 -1 8 1 1 -1 -7 -2 -3 0 0 1 -1 -2 1 0 -1 -3 -4 -4 0 1 -1 0 -2 1 1 -2 2 -1 0 -2 -2 -2 -3 -4 1 4 -2 2 -1 4 -1 -2 1 -4 -3 1 3 -1 1 -5 1 -1 1 -1 0 -5 -3 -4 -5 -1 -3 -3 -3 -1 -2 -2 -1 -1 -6 -3 -2 -3 -3 -3 0 -3 0 -4 2 -4 2 -4 0 -2 3 -6 0 -3 -1 -2 -1 -3 -1 -1 -3 1 -1 2 -2 1 -2 5 -3 3 0 2 1 4 -2 3 -4 4 -1 0 -6 -2 -3 3 -3 1 -6 -1 -4 1 -4 0 -2 -1 1 -2 0 -2 1 -1 -1 0 -2 1 -2 -1 -3 0 -4 2 -4 0 -4 1 -3 0 -4 -2 -5 -3 -5 -2 -3 -3 -1 -2 0 -4 0 -2 1 -2 -2 -4 -1 -4 0 -6 0 -3 1 -3 1 -2 1 -4 3 -4 2 -2 2 -3 5 -1 2 -2 4 1 4 1 4 1 3 0 3 2 1 3 1 5 1 1 3 1 5 1 5 0 3 1 1 -1 0 -3 -3 -3 -1 -3 1 -1 -1 -2 -1 -4 -1 2 -1 0 0 -1 0 -2 0 -2 0 -1 -1 -1 1 -1 -1 -2 -1 -2 -1 0 -1 -2 2 0 2 0 0 -1 1 1 2 0 1 0 2 0 3 0 1 0 1 1 2 0 1 -1 1 1 1 0 2 -1 1 0 2 -1 1 -1 2 -1 1 -1 0 -2 0 -1 -1 -2 -1 -2 0 -2 1 -2 0 -2 -1 0 -1 -3 1 -1 -1 -1 0 -1 1 -1 1 -3 2 -2 2 -2 2 -2 0 -1 2 0 2 -1 2 0 2 2 3 1 2 1 3 0 0 -1 2 0 3 -1 1 -1 2 -2 3 0 4 4 2 0 0 2 1 4 2 2 4 1 0 1 4 -1 4 3 2 1 2 2 2 0 1 -1 -1 -2 0 -1 -3 -1 2 -2 0 -3 -2 -3 2 -4 2 1 1 3 -2 2 0 4 6 2 0 2 1 2 2 -4 4 0 3 -3 0 -1 5 0 5 0 3 -2 4 -1 2 2 0 1 7 1 6 0 -5 -2 2 -2 4 -1 4 -2 1 -4 2 0 2 -1 4 -2 3 -3 0 -3 2 0 2 -2 2 -2 6 -1 1 1 4 0 5 -1 2 -1 4 -1 5 -4 1 -2 1 0 2 -3 2 -8 3 -1 0 -4 -3 -4 1 -1 9 -1 0 -5 4 3 6 -2 8 -3 3 -3 -1 -2 6 1 10 -3 7 1 7 -5 7 -5 4 -2 4 0 2 -1 2 -7 0 -3 -2 -8 -2 -3 -7 -7 -3 -6 -4 -4 -1 0 -2 -4 1 -9 -2 -8 0 -3 -2 -2 -1 -7 -5 -7 -1 -5 -4 -2 -1 -3 -5 0 -8 -2 -4 -2 -5 -1 -6 -4 -4 -5 -1 -4 1 -3 -1 -5 -1 -2 -4 -3 -5 -9 -5 -4 -3 -2 -3 -5 -3 -3 -2 -3 -6 -3 -3 1 -3 0 -5 2 -3 0 -3 2 0 -2 6 -4 -1 -4 3 -2 0 -3 -5 -6 -7 -3 -10 -1 -6 1 1 -3 -1 -4 1 -2 -3 -2 -5 -1 -5 2 -2 -1 1 -5 3 -2 3 2 2 -3 -5 -1 -4 -3 -1 -6 -1 -2 -5 0 -3 -3 -2 -4 5 -3 5 -1 -2 -5 -6 -2 -3 -6 -5 -2 -2 -3 2 -5 3 -3 -2 1 -4 0 -3 -2 -4 -1 -1 -5 -2 0 -6 1 -6 4 -6 3 -1 3 1 3 -2 3 -1 9 2 4 5 4 -7 2 5 4 1 8 6 -1 2 10 -3 1 -2 -6 -3 1 2 7 2 9 2 4 -2 5 0 5 2 0 3 8 4 8 2 8 -1 7 1 5 0 6 2 6 1 9 2 11 2 11 -1 8 -1 7 -5 3 0 2 -10 5 -9 6 -4 3 -2 4 1 1 -5 7 -4 9 -5 10 -2 2 -2 4 -4 3 -3 2 1 3 -2 4 2 4 3 3 3 4 -1 2 -2 -2 -3 2 1 1 -1 5 2 0 1 4 2 3 0 2 2 1 4 2 -1 1 2 1 0 2 1 2 2 0 2 4 2 2 -1 1 0 3 -1 5 1 1 0 4 -2 3 -2 2 -1 2 1 2 -1 0 -1 2 -3 1 -2 0 -1 -2 -2 -1 -1 -1 0 -1 2 -2 -1 -1 -1 -1 -2 0 -1 3 -1 -1 -2 1 -1 2 -2 0 -1 0 -2 0 0 -1 -1 1 -3 1 -1 1 1 1 0 1 -2 1 -2 1 -1 1 -1 2 -1 0 0 -1 -1 -1 -1 1 -1 1 -1 1 0 1 1 2 -2 0 1 1 -1 2 -3 2 -1 2 -2 1 -2 3 1 0 0 1 -2 1 -1 -1 -2 0 -2 0 -2 1 -3 1 -1 1 -3 1 -3 0 -2 1 -3 2 -6 5 -2 2 -4 1 -3 0 -4 -2 -3 -1 -3 2 -4 1 -5 2 -3 1 -6 2 -4 2 -2 2 -2 0 -5 1 -3 3 -5 3 -2 3 -2 2 2 1 -1 1 2 1 0 2 -2 2 0 2 -2 3 -5 5 -5 4 -2 3 -4 2 -1 1 1 3 -3 1 -3 3 -1 3 -3 1 -3 2 -2 3 0 1 -3 4 -2 4 0 2 -3 2 -2 0 -3 1 -1 -2 1 -2 1 -4 1 -2 4 -4 1 -1 1 0 0 -2 1 0 1 -3 2 -1 1 -2 3 -3 2 -4 1 -3 1 -2 1 -3 2 0 2 -2 2 -2 0 -1 -2 -2 -1 0 -1 3 -4 3 -3 2 -3 2 0 3 -1 3 -2 2 -3 2 -1 -1 -1 2 -3 1 -3 3 2 0 2 2 0 2 -4 3 -3 2 -1 3 -2 3 -3 4 -2 5 0 2 -4 3 -2 1 -1 1 -2 0 -2 2 -5 0 -1 1 -1 3 -5 5 -4 7 0 1 -2 2 -4 4 0 4 -3 3 1 4 0 4 -2 4 2 5 1 9 0 6 -2 5 -1 2 0 1 7 -2 3 -5 1 2 -1 4 -1 4 -1 0 -10 5 -3 2 -9 2 -3 5 1 3 -7 2 -1 4 -6 3 0 3 -2 2 -5 1 -1 5 -7 4 -2 5 -5 0 -8 0 -6 2 -10 5 -5 1 -9 1 -7 0 -10 2 -6 2 -5 -1 1 -3 -3 0 -6 -1 -4 -2 -6 -1 0 3 2 5 5 1 -1 1 -6 -2 -4 -4 -7 -3 4 -3 -5 -3 -6 -2 -5 -2 -1 -2 -8 -3 -1 -2 -6 -2 -3 0 -5 -1 -5 -2 -4 -2 -9 -1 -1 1 6 2 5 2 5 2 6 1 3 2 7 3 1 1 3 2 1 4 3 3 -6 -2 -2 1 -2 -2 -4 3 -1 -2 -2 2 -5 -2 -3 0 0 3 1 2 -4 2 -6 -1 -4 2 -4 2 0 2 -4 2 2 3 4 3 2 3 4 0 4 -1 4 3 3 -1 4 2 -1 2 -3 1 4 2 -3 0 -5 -1 -2 -1 -4 1 -7 -1 -7 1 -2 2 -7 3 7 2 12 3 4 0 -1 -3 11 1 -4 3 -7 2 -3 2 -5 2 -7 2 3 2 9 1 6 2 1 2 5 3 5 0 10 2 4 0 8 3 8 -1 3 -3 3 1 8 0 0 -1 7 -1 5 1 11 -2 10 0 3 -1 7 1 8 -2 5 0 9 -2 8 -2 5 -1 5 3 6 1 7 0 8 2 8 1 3 -2 4 1 1 2 4 0 8 -5 7 4 1 -4 6 1 2 1 6 0 7 -2 12 -2 7 -1 5 1 7 -3 -8 -2 10 -2 13 1 4 1 6 -3 5 2 -5 3 3 1 6 0 4 1 4 -1 5 -3 6 0 9 -2 7 1 8 0 -1 3 5 1 7 -2 0 -5 4 4 4 0 2 5 -6 3 -5 2 0 6 6 4 7 -1 5 -2 6 -6 -4 -2 9 -2,-571 366 -2 -3 11 2 7 -3 5 3 5 -2 4 -5 3 2 -4 5 4 1 5 -1 6 -2 3 -5 2 -3 8 -3 9 -2 0 -2 -9 0 4 -2 -2 -2 -9 1 -9 1 -6 0 -9 -2 -15 -1 -7 0 -2 2 -7 1 -5 0 -6 4 4 0 7 1 7 0 7 1 -10 1 -10 0 -8 0 -2 2 11 2 -7 -1 -9 2 4 4 4 2 13 3 5 -1,-523 367 -4 -3 -8 3 2 1 7 0 3 -1,-382 366 1 -2 -6 0 -5 0 -5 0 -2 0 -5 3 0 1 2 1 12 -1 8 -2,-433 366 4 -3 5 4 12 2 9 -5 -1 -4 10 2 5 2 11 -3 7 -2 1 -2 9 1 5 -3 12 -2 4 -2 5 -5 -9 -2 12 -4 8 -1 7 -4 8 -1 -2 -3 -9 -6 -6 2 -8 5 -6 -1 -1 -3 6 -2 6 -3 2 -1 4 -5 -2 -4 -6 2 -13 4 7 -5 5 -3 1 -1 -13 2 -11 3 -6 2 2 1 -8 3 -7 2 0 -1 -15 -1 -4 2 4 4 9 0 10 0 -1 2 1 3 7 4 -2 3 -2 1 -7 3 -10 1 3 2 -5 3 -5 0 -4 2 -2 -2 -10 0 -18 1 -10 1 -8 1 -5 2 6 2 -7 0 -2 5 4 5 5 2 13 1 -4 -3,-502 369 6 -1 9 1 1 -2 -4 -2 7 -2 -1 -5 -8 -2 -5 1 -3 2 -12 4 0 1 10 0 -6 3 6 2,718 366 -8 0 -10 1 -1 0 5 2 6 0 7 -2 1 -1,-466 364 -5 -4 -6 0 -3 5 0 2 3 2 4 2 11 0 9 -2 -7 -4 -6 -1,-602 357 -13 -2 -3 2 -12 2 2 2 4 4 4 3 -5 3 17 1 7 -1 13 0 5 -2 5 -2 -6 -1 -12 -3 -6 -4 0 -2,754 375 -6 -2 -8 1 -9 2 1 1 9 0 13 -2,-468 375 -3 -2 -7 0 -6 2 3 2 7 1 4 -2 2 -1,725 378 -4 -4 -18 0 -8 -1 -10 3 3 4 6 1 13 -1 18 -2,-492 384 3 -3 0 -2 -2 -4 -8 -1 -5 1 0 3 -9 0 0 4 6 0 7 1 7 0 1 1,-541 381 2 -2 4 1 6 0 0 -3 -3 -2 -16 -1 -13 -2 -8 0 0 2 10 2 -23 -1 -7 1 7 5 5 1 14 -1 9 -3 9 -1 -7 5 4 2 5 -1 2 -2,288 354 -3 -1 -17 1 -1 2 -9 1 -1 3 5 1 0 3 10 4 -4 1 12 4 -2 2 11 3 17 3 17 1 8 2 10 1 3 -2 -3 -2 -18 -2 -15 -3 -16 -4 -7 -5 -8 -5 1 -4 10 -4,-473 385 5 -1 10 0 4 -2 -1 -2 6 -1 3 -1 7 0 7 -1 8 1 10 1 8 0 6 -2 1 -2 -3 -2 -8 -1 -6 1 -14 -1 -11 0 -8 1 -13 1 -2 3 0 2 -5 3 -11 0 -6 2 2 2 11 -1,-581 388 -1 -4 -4 -1 -4 -1 -10 -2 -7 -1 -7 2 8 3 10 4 8 -1 7 1,-469 388 -2 -1 -10 1 -1 1 10 0 3 -1,-551 388 -9 -1 -8 2 4 1 8 1 7 -1 -2 -2,124 389 -12 -2 -8 1 3 2 -3 1 10 1 2 -2 8 -1,-548 393 -6 -1 -9 0 0 1 6 1 2 0 7 -1,-479 390 -8 -1 -4 1 -2 2 0 2 6 0 3 0 6 -2 -1 -2,-500 392 2 -2 -9 0 -8 2 -11 0 5 1 -6 2 0 2 9 -1 14 -2 4 -2,525 392 -28 -2 9 6 4 1 4 -1 13 -2 -2 -2,91 399 17 -4 -13 -2 -3 -4 -4 -1 -2 -4 -6 0 -11 3 4 2 -7 1 -10 4 -4 4 14 2 3 -2 7 0 2 2 7 0 6 -1,127 402 10 -2 -7 -2 -15 -1 -15 1 -1 1 -7 0 -5 3 15 1 8 -1 5 1 12 -1,256 403 -7 -1 -5 0 0 -1 -6 -1 -5 1 2 2 -11 0 10 1 8 0 1 -1 2 1 5 1 8 -1 -2 -1,500 394 -11 0 -14 1 -8 2 -4 4 -7 1 13 3 11 1 9 -2 12 -5 -1 -5,-435 398 6 -1 -7 -2 -9 -4 -9 0 -10 1 -6 2 0 2 4 1 -9 0 -5 2 -4 2 4 2 3 2 6 0 -3 1 12 0 6 -2 9 -1 8 -1 4 -4,-342 416 13 -1 11 0 9 -2 0 -1 -13 -2 -12 -1 -4 -1 11 0 -12 -4 -8 -1 -9 -4 -10 -1 -3 -1 -16 0 7 -1 -3 -1 4 -2 -5 -2 -7 -1 -3 -2 -7 -2 1 -1 8 0 1 -1 -14 -3 -13 1 -15 -1 -7 1 -9 0 -1 3 9 1 -2 4 3 0 13 -2 -7 3 -8 1 4 2 9 1 2 2 -8 2 -2 2 14 0 4 -1 8 2 -11 1 -18 0 -9 1 -4 2 -6 2 -1 1 8 1 5 1 10 0 8 2 6 0 5 -1 4 2 7 1 8 1 16 0 2 -1 15 1 11 0 11 0,-135 418 31 -4 -9 -2 -20 -1 -27 0 3 -1 18 1 15 -2 9 1 5 -1 -6 -3 13 2 24 2 15 -1 3 -3 -20 -3 -3 -1 -16 -1 11 0 -5 -4 -5 -3 1 -6 6 -3 -8 0 -8 -2 9 -3 1 -4 -5 0 6 -5 -11 0 6 -2 -2 -2 -7 0 -7 0 6 -4 0 -2 -9 2 -3 -1 7 -2 6 -3 2 -4 -9 -1 -4 2 -6 3 2 -3 -6 -3 13 0 7 0 -13 -5 -14 -4 -14 -1 -6 0 -5 -2 -7 -6 -11 -3 -3 0 -7 -2 -7 -1 -4 -3 0 -3 -3 -4 -8 -4 2 -3 -2 -5 -3 -5 -7 0 -7 4 -10 0 -5 3 -4 5 -8 6 -3 3 0 5 -7 5 1 3 -3 2 5 6 8 2 2 2 1 4 -6 -2 -3 -1 -4 -1 -6 2 -1 3 2 3 5 0 10 -1 -9 3 -4 2 -5 -1 -4 1 5 5 -3 2 -4 3 -6 6 -6 1 0 3 -13 3 -11 0 -13 0 -13 -1 -5 2 -9 3 13 2 10 0 -21 1 -11 2 0 2 19 3 18 2 2 2 -13 2 4 2 18 3 7 1 -2 2 12 1 15 1 15 0 6 -2 13 3 12 -2 7 0 10 -2 -11 3 0 2 17 3 18 0 6 2 18 0 40 0";

/* ===== models/circle-tools ===== */
/* Angles are measured anticlockwise as seen from above (or from the front for the upright wheel). */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  K.PATH = 0xdc143c; K.TAU = 2 * Math.PI; K.rad = d => d * Math.PI / 180;
  K.polar = (r, a, y = 0) => [r * Math.cos(a), y, -r * Math.sin(a)];
  /* Flat round line through a list of [x, y] points, with mitred corners. */
  K.trace = (color, r = .05, N = 260, i = .75) => {
    const S = 8, g = new T.BufferGeometry(), P = new Float32Array(N * S * 3), Q = new Float32Array(N * S * 3), ix = [];
    for (let i = 0; i < N - 1; i++) for (let k = 0; k < S; k++) { const a = i * S + k, b = i * S + (k + 1) % S; ix.push(a, b, a + S, b, b + S, a + S); }
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Q, 3)); g.setIndex(ix);
    const o = new T.Group(), m = K.mesh(g, M.glow(color, i), null, null, false), sg = new T.SphereGeometry(r, 14, 10), c0 = K.mesh(sg, M.glow(color, i), null, null, false), c1 = c0.clone(); m.frustumCulled = false; o.add(m, c0, c1);
    const unit = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return l < 1e-7 ? null : [x / l, y / l]; };
    o.set = p => {
      const n = Math.min(N, p.length); o.visible = n > 1; if (n < 2) return;
      for (let i = 0; i < n; i++) {
        const c = p[i], a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], u = unit(a, c) || unit(c, b) || [1, 0], v = unit(c, b) || u, tx = u[0] + v[0], ty = u[1] + v[1], l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l, k = r / Math.max(.45, Math.abs(nx * -u[1] + ny * u[0]));
        for (let j = 0; j < S; j++) { const w = j / S * 2 * Math.PI, e = Math.cos(w), f = Math.sin(w), q = (i * S + j) * 3; P[q] = c[0] + nx * e * k; P[q + 1] = c[1] + ny * e * k; P[q + 2] = f * r; Q[q] = nx * e; Q[q + 1] = ny * e; Q[q + 2] = f; }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; g.setDrawRange(0, (n - 1) * S * 6); c0.position.set(p[0][0], p[0][1], 0); c1.position.set(p[n - 1][0], p[n - 1][1], 0);
    };
    /* arc of a circle from angle a0 to angle a1 */
    o.arc = (R, a0, a1, max = 1e9) => { const d = K.clamp(a1 - a0, -max, max); if (Math.abs(d) * R < r * .2) { o.visible = false; return; } const n = Math.max(4, Math.min(N - 1, Math.ceil(Math.abs(d) / .03))), p = []; for (let i = 0; i <= n; i++) { const a = a0 + d * i / n; p.push([R * Math.cos(a), R * Math.sin(a)]); } o.set(p); };
    return o;
  };
  /* The same line, lying flat at height y */
  K.flat = (color, r, y, N, i) => { const o = K.trace(color, r, N, i); o.rotation.x = -Math.PI / 2; o.position.y = y; return o; };
  /* Arrow at any place. dir: heading angle, len: length. K.vec lies in the horizontal plane, K.vecUp in the upright plane. */
  const arrow = (c, r) => { const a = K.arrow(c, r), m = a.children[0].material; m.color.multiplyScalar(.25); m.emissiveIntensity = .72; return a; }; // deep colour, readable against light and dark scenes
  K.vec = (color, r) => { const g = new T.Group(), a = arrow(color, r); g.add(a); g.put = (p, dir, len) => { g.position.set(p[0], p[1], p[2]); g.rotation.y = dir; a.setLen(len); }; return g; };
  K.vecUp = (color, r) => { const g = new T.Group(), a = arrow(color, r); g.add(a); g.put = (p, dir, len) => { g.position.set(p[0], p[1], p[2]); g.rotation.z = dir; a.setLen(len); }; return g; };
  /* Straight rod between two points, updated every frame */
  K.link = (mat, r) => { const m = K.mesh(new T.CylinderGeometry(r, r, 1, 10), mat, null, null, false), a = new T.Vector3(), b = new T.Vector3(), up = new T.Vector3(0, 1, 0); m.put = (p, q) => { a.set(...p); b.set(...q); m.position.copy(a).add(b).multiplyScalar(.5); b.sub(a); const L = b.length(); m.visible = L > 1e-4; m.scale.y = Math.max(L, 1e-4); m.quaternion.setFromUnitVectors(up, b.normalize()); }; return m; };
  /* Round display base with a softly lit edge */
  K.roundBase = (b, R, y, h = .5) => { b.add(K.lathe([[0, -h], [R - .05, -h], [R, -h + .05], [R, -.06], [R - .06, 0], [0, 0]], 120), M.satin(0x0a3058), [0, y, 0]).add(new T.TorusGeometry(R + .002, .016, 8, 160), M.glow(0xffc20e, .8), [0, y - h * .62, 0], [Math.PI / 2, 0, 0], [1, 1, 1], true); };
  /* Flat ring or disc with a drawn texture; draw(ctx, size, metres-to-pixels) */
  K.disc = (R, px, draw, mat = {}) => { const t = K.canvasTex(px, px, (c, w) => { c.translate(w / 2, w / 2); draw(c, w / 2 / R); }); return K.mesh(new T.CircleGeometry(R, 120).rotateX(-Math.PI / 2), new T.MeshStandardMaterial(Object.assign({ map: t, roughness: .85 }, mat)), null, null, false); };
})();

/* ===== models/race-ring ===== */
/* Round race circuit. Radius of the driving line: 4 units = 30 m. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  LAB.raceRing = (root, R) => {
    const b = new K.Batch(), W = .62, top = 0; K.roundBase(b, 6.35, -.05, .5);
    const ground = K.disc(6.28, 2048, (c, k) => {
      const ring = (r0, r1, col) => { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r1 * k, 0, K.TAU); c.arc(0, 0, r0 * k, K.TAU, 0, true); c.fill(); }, r = K.rng(8);
      ring(0, 6.3, '#5c8a4b'); for (let i = 0; i < 9; i++) if (i % 2) ring(i * .36, (i + 1) * .36, '#669755'); ring(R + W + .42, 6.3, '#55814a'); ring(R + W + .1, R + W + .42, '#c9b98f'); ring(R - W - .32, R - W - .1, '#c9b98f');
      ring(R - W - .1, R + W + .1, '#f3f5f7'); const n = 84; for (const e of [R - W - .05, R + W + .05]) for (let i = 0; i < n; i += 2) { c.strokeStyle = '#d3202e'; c.lineWidth = .1 * k; c.beginPath(); c.arc(0, 0, e * k, i / n * K.TAU, (i + 1) / n * K.TAU); c.stroke(); }
      ring(R - W, R + W, '#43484e'); for (let i = 0; i < 15000; i++) { const a = r() * K.TAU, q = (R - W + r() * 2 * W) * k, v = r() > .5 ? 255 : 0; c.fillStyle = `rgba(${v},${v},${v},${r() * .11})`; c.fillRect(Math.cos(a) * q, Math.sin(a) * q, 2.4, 2.4); }
      c.strokeStyle = 'rgba(12,14,18,.28)'; c.lineWidth = .3 * k; c.beginPath(); c.arc(0, 0, R * k, 0, 7); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = .035 * k; for (const e of [R - W + .05, R + W - .05]) { c.beginPath(); c.arc(0, 0, e * k, 0, 7); c.stroke(); }
      for (let i = 0; i < 2; i++) for (let j = 0; j < 12; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#fff'; c.fillRect((-.11 + i * .11) * k, (R - W + .05 + j * (2 * W - .1) / 12) * k, .11 * k, (2 * W - .1) / 12 * k); }
    }, { roughness: .92 }); ground.position.y = top; root.add(ground);
    // tyre wall outside the track, open at the front so nothing hides the car
    const ty = [], cols = [0xdc143c, 0xf4f6f9, 0x1f74d6]; for (let a = -20; a <= 200; a += 2.4) ty.push(a); const tg = new T.TorusGeometry(.055, .027, 8, 16).rotateX(Math.PI / 2), ti = new T.InstancedMesh(tg, new T.MeshStandardMaterial({ roughness: .8 }), ty.length * 2), m4 = new T.Matrix4(), col = new T.Color(); ty.forEach((a, i) => { const p = K.polar(R + W + .36, K.rad(a)); for (const h of [0, 1]) { ti.setMatrixAt(i * 2 + h, m4.makeTranslation(p[0], .03 + h * .052, p[2])); ti.setColorAt(i * 2 + h, col.setHex(h ? cols[(i / 4 | 0) % 3] : 0x1b1d20)); } }); ti.castShadow = true; ti.frustumCulled = false; root.add(ti);
    for (const [a, L] of [[52, 12], [90, 13], [128, 12]]) { const s = LAB.grandstand(L), p = K.polar(5.28, K.rad(a), 0); s.scale.setScalar(.17); s.position.set(...p); s.rotation.y = Math.atan2(-Math.cos(K.rad(a)), Math.sin(K.rad(a))); root.add(s); }
    // timing tower in the middle, with screens on four sides
    b.add(K.cyl(.62, .66, .06, 60), M.concrete(0xb3b8bb), [0, .03, 0]).add(K.lathe([[.3, 0], [.22, .1], [.15, .5], [.14, .95], [.3, 1.08], [.33, 1.12]], 48), M.paint(0xf1f4f8), [0, .05, 0]).add(K.cyl(.33, .33, .16, 48), K.once('towerglass', () => new T.MeshPhysicalMaterial({ color: 0x16242f, roughness: .06, metalness: .55, clearcoat: 1 })), [0, 1.24, 0]).add(K.lathe([[.38, 0], [.38, .04], [.2, .1], [0, .12]], 48), M.paint(0xdc143c), [0, 1.32, 0]).add(K.cyl(.008, .012, .4, 10), M.metal(), [0, 1.62, 0]).add(new T.SphereGeometry(.028, 14, 10), M.glow(0xff2a22, 1.8), [0, 1.83, 0]);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.add(K.rbox(.02, .02, .03, .006), M.glow(0xffe2ae, 1.6), [Math.cos(a) * .36, 1.14, Math.sin(a) * .36]); }
    // start posts with flags, marshal huts
    for (const s of [-1, 1]) { const z = R + s * (W + .24); b.add(K.cyl(.014, .018, .62, 12), M.metal(0xd3d9de, .25), [0, .31, z]).add(K.extrude([[0, 0], [.3, .02], [.3, .19], [0, .17]], .012, .004), M.paint(s > 0 ? 0xdc143c : 0xffc20e), [.014, .42, z]); }
    for (const a of [15, 165]) { const p = K.polar(5.45, K.rad(a)); b.add(K.rbox(.34, .3, .34, .02), M.satin(0xf4f6f9), [p[0], .15, p[2]]).add(K.rbox(.42, .04, .42, .015), M.paint(0x1f5fa8), [p[0], .32, p[2]]).add(K.rbox(.36, .1, .2, .01), M.dark(), [p[0], .2, p[2]]); }
    b.build(root); const tr = []; for (const [a, r, s] of [[5, 5.55, .3], [28, 5.7, .34], [150, 5.7, .35], [176, 5.6, .3], [-14, 5.7, .27], [195, 5.7, .28], [70, 2.2, .24], [100, 2.35, .2], [118, 2.0, .26], [40, 2.3, .2], [150, 2.2, .22], [10, 2.35, .2]]) tr.push([...K.polar(r, K.rad(a), 0), s]); root.add(LAB.trees(tr, 9, 200));
  };
  LAB.cone = () => { const g = new T.Group(), b = new K.Batch(); b.add(K.rbox(.2, .025, .2, .01), M.satin(0x20262c), [0, .012, 0]).add(K.lathe([[.075, .02], [.02, .24], [.012, .25], [0, .25]], 28), M.satin(0xf2600c)).add(K.lathe([[.0535, .1], [.036, .165], [.034, .165], [.05, .1]], 28), M.satin(0xffffff), [0, 0, 0], [0, 0, 0], [1.04, 1, 1.04]); return b.build(g); };
})();

/* ===== models/ferris-wheel ===== */
/* Observation wheel, radius 12 m. Built in units of 4 m. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  const cabin = c => {
    const g = new T.Group(), b = new K.Batch(), p = M.paint(c), al = M.metal(0xc3c9cd, .28);
    b.add(K.lathe([[0, -.62], [.17, -.62], [.235, -.57], [.25, -.44], [.25, -.4], [.235, -.4], [.225, -.55], [0, -.58]], 44), p).add(new T.TorusGeometry(.25, .012, 10, 48), al, [0, -.4, 0], [Math.PI / 2, 0, 0]).add(K.lathe([[.262, -.135], [.27, -.115], [.2, -.055], [.06, -.015], [0, -.01]], 44), p).add(new T.TorusGeometry(.256, .01, 8, 48), M.glow(0xffd98a, 1.1), [0, -.14, 0], [Math.PI / 2, 0, 0], [1, 1, 1], true);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .52; b.add(K.cyl(.007, .007, .28, 8), al, [Math.cos(a) * .244, -.27, Math.sin(a) * .244]); } b.add(K.lathe([[.1, -.52], [.2, -.52], [.2, -.49], [.1, -.49]], 36), M.wood()).add(K.cyl(.012, .012, .1, 12), al, [0, -.01, 0]).add(K.zcyl(.022, .022, .74, 16), al, [0, 0, 0]);
    b.build(g); const gl = K.mesh(K.once('cab-glass', () => K.cyl(.243, .243, .26, 44).toNonIndexed()), M.glass(0xbfe3f2, .2), [0, -.27, 0], null, false); g.add(gl); return g;
  };
  LAB.ferris = (R, HY, n) => {
    const g = new T.Group(), w = new T.Group(), b = new K.Batch(), wh = M.paint(0xf1f4f8), nv = M.paint(0x0b4fb3), al = M.metal(0xc3c9cd, .28), Z = .36, cabs = []; g.add(w); w.position.y = HY;
    for (const z of [-Z, Z]) { b.add(new T.TorusGeometry(R, .036, 12, 160), wh, [0, 0, z]).add(new T.TorusGeometry(R - .34, .024, 10, 140), wh, [0, 0, z]).add(new T.TorusGeometry(R * .42, .018, 10, 100), al, [0, 0, z]); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, c = Math.cos(a), s = Math.sin(a); K.rod(b, i % 2 ? al : wh, [c * .2, s * .2, z * .7], [c * R, s * R, z], i % 2 ? .009 : .018, 8); const a2 = a + Math.PI / n; K.rod(b, wh, [c * R, s * R, z], [Math.cos(a2) * (R - .34), Math.sin(a2) * (R - .34), z], .01, 6); K.rod(b, wh, [Math.cos(a2) * R, Math.sin(a2) * R, z], [c * (R - .34), s * (R - .34), z], .01, 6); } }
    for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n; K.rod(b, al, [Math.cos(a) * (R - .34), Math.sin(a) * (R - .34), -Z], [Math.cos(a) * (R - .34), Math.sin(a) * (R - .34), Z], .012, 6); }
    const blb = [0xffd98a, 0xff5a5a, 0x7db8ff]; for (let i = 0; i < 60; i++) { const a = i * K.TAU / 60; b.add(new T.SphereGeometry(.024, 8, 6), M.glow(blb[i % 3], 1.7), [Math.cos(a) * R, Math.sin(a) * R, Z + .045], [0, 0, 0], [1, 1, 1], true); }
    b.add(K.zcyl(.24, .24, .62, 40), nv).add(K.zlathe([[0, .3], [.2, .3], [.24, .33], [.2, .4], [.08, .44], [0, .44]], 40), M.paint(0xffc20e)).build(w); const s0 = new K.Batch(), HX = 1.75; s0.add(K.zcyl(.09, .09, 1.7, 24), al, [0, HY, 0]);
    for (const z of [-.78, .78]) { for (const s of [-1, 1]) { K.rod(s0, nv, [0, HY, z], [s * HX, .1, z * 1.25], .07, 20); s0.add(K.rbox(.5, .14, .5, .04), M.concrete(0xb3b8bb), [s * HX, .1, z * 1.25]); } K.rod(s0, nv, [-HX * .5, HY * .5 + .05, z * 1.125], [HX * .5, HY * .5 + .05, z * 1.125], .035, 14); s0.add(new T.SphereGeometry(.15, 28, 20), nv, [0, HY, z]); } s0.build(g);
    const cc = [0xdc143c, 0xf4f1e6, 0x1f74d6, 0xffc20e, 0xf4f1e6, 0x2e9e5b, 0x1f74d6, 0xf4f1e6, 0xffc20e, 0x2e9e5b, 0x1f74d6, 0xf4f1e6]; for (let i = 0; i < n; i++) { const c = cabin(cc[i % 12]); g.add(c); cabs.push(c); }
    [[LAB.cast.student, -.09, .5], [LAB.cast.observer, .09, -.5]].forEach(([f, x, r]) => { const p = f(); p.sit(.34); p.g.scale.setScalar(.2); p.g.position.set(x, -.6, .02); p.g.rotation.y = -Math.PI / 2 + r; cabs[0].add(p.g); });
    return { g, cabs, pose: a => { w.rotation.z = a; cabs.forEach((c, i) => { const q = a + i * K.TAU / n; c.position.set(R * Math.cos(q), HY + R * Math.sin(q), 0); }); } };
  };
  LAB.booth = (b, x, y, z) => {
    b.add(K.rbox(1, .5, .8, .03), M.paint(0x0b4fb3), [x, y + .25, z]).add(K.rbox(.96, .55, .76, .02), K.once('towerglass', () => new T.MeshPhysicalMaterial({ color: 0x16242f, roughness: .06, metalness: .55, clearcoat: 1 })), [x, y + .76, z]).add(K.rbox(1.16, .05, .3, .015), M.satin(0xf4f6f9), [x, y + .52, z + .48]);
    for (const q of [-.49, 0, .49]) b.add(K.box(.04, .56, .04), M.satin(0xf4f6f9), [x + q, y + .77, z + .385]); for (let i = 0; i < 8; i++) b.add(K.extrude([[-.08, 0], [.08, 0], [.08, .5], [-.08, .5]], .02, .004).rotateX(Math.PI / 2 - .35), M.satin(i % 2 ? 0xf4f6f9 : 0xdc143c), [x - .56 + i * .16, y + 1.12, z + .3]); b.add(K.rbox(1.3, .07, 1, .03), M.paint(0xf1f4f8), [x, y + 1.13, z - .05]).add(K.rbox(.8, .16, .05, .02), M.glow(0xffc873, 1), [x, y + 1.25, z + .1]);
  };
})();

/* ===== models/arm-rig ===== */
/* Bench-top motor with a rotating arm, light gate and digital timer. Metres. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  LAB.armRig = () => {
    const g = new T.Group(), b = new K.Batch(), al = M.metal(0xb4bbc2, .4), dk = M.dark(), br = M.metal(0xc9a24a, .3), arm = new T.Group(), ab = new K.Batch();
    b.add(K.rbox(.2, .016, .2, .006, 3), M.paint(0x0a3058), [0, .01, 0]).add(K.lathe([[0, 0], [.056, 0], [.058, .004], [.058, .05], [.054, .056], [.022, .062], [.02, .072], [0, .072]], 56), M.paint(0x1f5fa8), [0, .018, 0]); for (let i = 0; i < 20; i++) { const a = i * K.TAU / 20; b.add(K.rbox(.006, .03, .004, .0015), dk, [Math.cos(a) * .058, .045, Math.sin(a) * .058], [0, -a, 0]); } for (const x of [-.08, .08]) for (const z of [-.08, .08]) b.add(K.cyl(.007, .007, .006, 6), br, [x, .021, z]); b.add(K.cyl(.008, .008, .05, 20), al, [0, .105, 0]);
    // slot sensor in front of the motor
    b.add(K.rbox(.03, .085, .05, .004), M.satin(0x20344c), [0, .045, .092]).add(K.rbox(.034, .03, .01, .002), M.satin(0x20344c), [0, .1, .082]).add(K.rbox(.034, .03, .01, .002), M.satin(0x20344c), [0, .1, .108]).add(K.rbox(.03, .008, .036, .002), M.satin(0x20344c), [0, .087, .095]).add(K.box(.01, .006, .001), M.glow(0x2ee06a, 1.6), [0, .06, .1176]).build(g);
    ab.add(K.rbox(.53, .012, .024, .003), al, [.075, 0, 0]).add(K.cyl(.024, .024, .022, 32), dk, [0, 0, 0]).add(K.cyl(.012, .012, .03, 6), br, [0, .006, 0]).add(K.xlathe([[0, 0], [.024, 0], [.026, .003], [.026, .035], [.024, .038], [0, .038]], 32), br, [-.185, 0, 0]).add(K.cyl(.003, .003, .03, 12), M.satin(0xdc143c), [.095, -.018, 0]); for (let i = 5; i <= 34; i++) ab.add(K.box(.001, .0006, i % 5 ? .008 : .018), M.satin(0x182c46), [i / 100, .0064, 0]); ab.build(arm); arm.position.y = .122; g.add(arm);
    const ball = new T.Group(), q = new K.Batch(); q.add(K.rbox(.026, .02, .036, .004), dk, [0, 0, 0]).add(K.cyl(.004, .004, .022, 12), al, [0, .02, 0]).add(new T.SphereGeometry(.024, 40, 28), M.paint(0xdc143c), [0, .046, 0]).build(ball); arm.add(ball); const led = K.mesh(new T.SphereGeometry(.005, 12, 8), M.glow(0xff2430, 2), [0, .072, .092], null, false); g.add(led);
    return { g, H: .168, set: r => { ball.position.x = r; }, pose: a => { arm.rotation.y = a; }, led };
  };
  LAB.bigTimer = rows => {
    const g = new T.Group(), b = new K.Batch(), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 768; c.height = 300; const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.anisotropy = 8;
    b.add(K.rbox(.5, .24, .12, .016, 3), M.satin(0xe9edf2), [0, .13, 0]).add(K.rbox(.47, .2, .01, .006), M.dark(), [0, .133, .058]); for (const s of [-.19, .19]) b.add(K.cyl(.014, .016, .012, 16), M.dark(), [s, .004, .03]); b.add(K.tube([[-.13, .24, -.02], [-.1, .285, -.02], [.1, .285, -.02], [.13, .24, -.02]], .007, 24, 10, false, .5), M.metal()).build(g);
    g.add(K.mesh(new T.PlaneGeometry(.45, .176), new T.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: tx, roughness: .5 }), [0, .133, .0638], null, false)); let last = '';
    return { g, set: q => { const k = q.join(); if (k === last) return; last = k; x.fillStyle = '#06131f'; x.fillRect(0, 0, 768, 300); x.textBaseline = 'middle'; rows.forEach(([n, col], i) => { const y = 80 + i * 142; x.fillStyle = '#c6d3e0'; x.font = '600 62px system-ui,sans-serif'; x.textAlign = 'left'; x.fillText(n, 30, y); x.fillStyle = col; x.font = '700 92px ui-monospace,Menlo,Consolas,monospace'; x.textAlign = 'right'; x.fillText(q[i], 744, y); }); tx.needsUpdate = true; } };
  };
})();

/* ===== models/carousel ===== */
/* Fairground carousel, platform radius 4.8 m. The roof is cut away so that the riders can be seen from above. */
(function () {
  const K = LAB.kit, S = LAB.sdf, M = K.mat, T = THREE;
  const H = {
    body: () => K.once('hs-body', () => S.mesh((x, y, z) => {
      const az = Math.abs(z); let d = S.ell(x, y, z, 0, .01, 0, .44, .185, .16);
      d = S.smin(d, S.ell(x, y, z, .3, .05, 0, .19, .21, .155), .1); d = S.smin(d, S.ell(x, y, z, -.31, .05, 0, .2, .205, .175), .1);
      d = S.smin(d, S.cap(x, y, z, [.38, .12, 0], [.62, .5, 0], .135, .078), .1); d = S.smin(d, S.cap(x, y, z, [.63, .53, 0], [.86, .37, 0], .082, .05), .05); d = S.smin(d, S.cap(x, y, az, [.6, .59, .035], [.59, .68, .045], .02, .008), .02);
      const leg = (a, b, c, r) => { d = S.smin(d, S.cap(x, y, z, a, b, r, r * .56), .05); d = S.smin(d, S.cap(x, y, z, b, c, r * .56, r * .42), .02); };
      leg([.34, -.06, .09], [.66, -.14, .1], [.6, -.42, .1], .078); leg([.32, -.06, -.09], [.52, -.32, -.1], [.32, -.5, -.1], .078); leg([-.36, -.02, .1], [-.42, -.33, .11], [-.7, -.5, .11], .098); leg([-.34, -.02, -.1], [-.28, -.36, -.11], [-.5, -.56, -.11], .098); return d;
    }, [-.82, -.66, -.24], [.98, .74, .24], .033)),
    hair: () => K.once('hs-hair', () => S.mesh((x, y, z) => {
      let d = S.cap(x, y, z, [.24, .27, 0], [.52, .62, 0], .05, .045); d = S.smin(d, S.ell(x, y, z, .66, .62, 0, .07, .035, .04), .04); d = S.smax(d, -.016 - .016 * Math.sin((x + y) * 55) - (.05 - Math.abs(z)) * .0, .02) ;
      d = Math.min(d, S.smin(S.cap(x, y, z, [-.48, .13, 0], [-.68, .1, 0], .05, .062), S.cap(x, y, z, [-.68, .1, 0], [-.83, -.3, 0], .066, .02), .05)); return d;
    }, [-.94, -.38, -.1], [.8, .72, .1], .028)),
    saddle: () => K.once('hs-saddle', () => { const b = new K.Batch(), m = M.satin(0xffffff); b.add(S.mesh((x, y, z) => S.smax(S.smax(S.ell(x, y, z, 0, .015, 0, .46, .205, .182), Math.abs(x + .02) - .19, .02), -y - .06, .02), [-.26, -.12, -.24], [.24, .28, .24], .022), m).add(S.mesh((x, y, z) => S.smin(S.box(x, y, z, 0, .215, 0, .15, .02, .1, .02), Math.min(S.cap(x, y, z, [-.15, .22, -.07], [-.15, .22, .07], .045), S.cap(x, y, z, [.13, .23, 0], [.15, .29, 0], .03, .02)), .05), [-.24, .15, -.16], [.24, .36, .16], .018), m); return b.build(new T.Group()).children[0].geometry; }),
    trim: () => K.once('hs-trim', () => { const b = new K.Batch(), m = M.satin(0xffffff); b.add(K.tube([[.83, .43, .05], [.8, .47, 0], [.83, .43, -.05], [.8, .33, 0], [.83, .43, .05]], .01, 30, 6), m).add(K.tube([[.8, .44, .055], [.62, .5, .085], [.4, .36, .13], [.14, .26, .05]], .009, 30, 6), m).add(K.tube([[.8, .44, -.055], [.62, .5, -.085], [.4, .36, -.13], [.14, .26, -.05]], .009, 30, 6), m).add(new T.TorusGeometry(.195, .014, 8, 36), m, [.33, .06, 0], [0, Math.PI / 2, .35]); for (const [x, y, z] of [[.6, -.44, .1], [.32, -.52, -.1], [-.7, -.52, .11], [-.5, -.58, -.11]]) b.add(K.cyl(.036, .05, .06, 14), m, [x, y, z]); return b.build(new T.Group()).children[0].geometry; })
  };
  LAB.carousel = (rings, DECK) => {
    const st = new T.Group(), g = new T.Group(), b = new K.Batch(), sb = new K.Batch(), RP = 4.8, TOP = 3.75, gold = M.metal(0xd9a93c, .25), cream = M.paint(0xf6efdc), red = M.paint(0xb8142c), nv = M.paint(0x0b3f8f);
    sb.add(K.lathe([[0, 0], [5.25, 0], [5.25, .12], [4.95, .12], [4.95, .2], [0, .2]], 120), M.concrete(0xb3b8bb)).build(st);
    b.add(K.lathe([[4.3, .22], [RP - .06, .22], [RP, .25], [RP, DECK - .03], [RP - .03, DECK - .002], [4.3, DECK - .002]], 140), red); for (let i = 0; i < 48; i++) { const a = i * K.TAU / 48; b.add(new T.SphereGeometry(.035, 10, 8), M.glow(0xffd98a, 1.6), K.polar(RP + .005, a, .31), [0, 0, 0], [1, 1, 1], true); } b.add(new T.TorusGeometry(RP, .022, 10, 160), gold, [0, DECK - .01, 0], [Math.PI / 2, 0, 0]);
    const deck = K.disc(RP - .02, 1536, (c, k) => { const r = K.rng(4); c.fillStyle = '#a8754a'; c.beginPath(); c.arc(0, 0, RP * k, 0, 7); c.fill(); for (let i = 0; i < 96; i++) { c.fillStyle = ['#b07c4f', '#9f6d43', '#b98659', '#a4734a'][r() * 4 | 0]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, RP * k, i * K.TAU / 96, (i + .94) * K.TAU / 96); c.fill(); } for (const [r0, w, s] of [[RP - .12, .12, '#0b3f8f'], [RP - .25, .03, '#d9a93c'], [1.2, .18, '#0b3f8f']]) { c.strokeStyle = s; c.lineWidth = w * k; c.beginPath(); c.arc(0, 0, r0 * k, 0, 7); c.stroke(); } }, { roughness: .55 }); deck.position.y = DECK; g.add(deck);
    // centre column: painted panels, mirrors, bulbs and crown
    const n = 10, rc = .86; for (let i = 0; i < n; i++) { const a = (i + .5) * K.TAU / n, w = 2 * rc * Math.tan(Math.PI / n), ro = [0, a + Math.PI / 2, 0], P = (r, y) => K.polar(r, a, y); b.add(K.rbox(w, 2.5, .05, .012), i % 2 ? cream : red, P(rc, DECK + 1.25), ro).add(K.rbox(w * .62, 1.15, .02, .008), K.once('mirror', () => new T.MeshStandardMaterial({ color: 0xdfe9ee, metalness: 1, roughness: .06 })), P(rc + .035, DECK + 1.45), ro).add(new T.TorusGeometry(w * .22, .018, 8, 28), gold, P(rc + .035, DECK + .42), ro); for (const [yy, hh] of [[.86, .03], [2.05, .03]]) b.add(K.rbox(w * .72, hh, .03, .008), gold, P(rc + .04, DECK + yy), ro); const p = K.polar(rc + .06, a + Math.PI / n, 0); b.add(K.cyl(.035, .045, 2.5, 16), gold, [p[0], DECK + 1.25, p[2]]); for (let k = 0; k < 5; k++) b.add(new T.SphereGeometry(.028, 8, 6), M.glow(0xffd98a, 1.7), [p[0] * 1.045, DECK + .35 + k * .45, p[2] * 1.045], [0, 0, 0], [1, 1, 1], true); }
    b.add(K.lathe([[.95, 2.85], [1.12, 2.92], [1.16, 3.05], [1.1, 3.1]], 60), gold); for (let i = 0; i < 20; i++) b.add(K.loft([[...Array(2)].map((_, k) => { const q = K.polar(1.62, (i + k) * K.TAU / 20, 3.62); return q; }).concat([K.polar(1.6, (i + 1) * K.TAU / 20, 3.6), K.polar(1.6, i * K.TAU / 20, 3.6)]), [K.polar(.1, i * K.TAU / 20, 4.5), K.polar(.1, (i + 1) * K.TAU / 20, 4.5), K.polar(.08, (i + 1) * K.TAU / 20, 4.48), K.polar(.08, i * K.TAU / 20, 4.48)]]), i % 2 ? cream : red); // striped crown
    for (let i = 0; i < 20; i++) { const a = (i + .5) * K.TAU / 20; b.add(new T.CircleGeometry(.25, 20, Math.PI, Math.PI), K.once('scal' + i % 2, () => new T.MeshStandardMaterial({ color: i % 2 ? 0xb8142c : 0xf6efdc, roughness: .6, side: T.DoubleSide })), K.polar(1.62, a, 3.63), [0, a + Math.PI / 2, 0]); } b.add(new T.TorusGeometry(1.62, .03, 10, 90), gold, [0, 3.63, 0], [Math.PI / 2, 0, 0]).add(new T.SphereGeometry(.14, 28, 20), gold, [0, 4.6, 0]).add(K.lathe([[.05, 0], [.02, .3], [0, .42]], 16), gold, [0, 4.7, 0]).add(K.cyl(.8, .8, 1.2, 40), nv, [0, 3.3, 0]);
    // light roof frame
    b.add(new T.TorusGeometry(RP - .1, .035, 10, 160), gold, [0, TOP - .25, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 60; i++) b.add(new T.SphereGeometry(.036, 8, 6), M.glow([0xffd98a, 0xff6a5a, 0x7db8ff][i % 3], 1.6), K.polar(RP - .1, i * K.TAU / 60, TOP - .32), [0, 0, 0], [1, 1, 1], true); for (let i = 0; i < 12; i++) K.rod(b, gold, K.polar(1.1, i * K.TAU / 12, TOP), K.polar(RP - .1, i * K.TAU / 12, TOP - .25), .018, 8); b.build(g);
    // horses: one instanced draw per part
    const L = []; for (const [r, k] of rings) for (let i = 0; i < k; i++) L.push([r, i * K.TAU / k, L.length]); const N = L.length, m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1), col = new T.Color(), HB = [0xf7f3ea, 0xe9d9bd, 0x6d4630, 0xf7f3ea, 0x3a2a22, 0xcfd4d8], HS = [0xb8142c, 0x0b4fb3, 0x2e9e5b, 0x7a4fa3, 0xe08a00], HH = [0xe8c069, 0x4a2c1a, 0x17110e, 0xb7bfc6, 0xf0e6d2, 0x3a3f4c];
    const inst = (geo, mat, c, y = DECK + .95, fwd = 0) => { const I = new T.InstancedMesh(geo, mat, N); L.forEach((p, i) => { I.setMatrixAt(i, m4.compose(new T.Vector3(...K.polar(p[0], p[1] + fwd / p[0], y)), q.setFromAxisAngle(up, p[1] + Math.PI / 2), one)); if (c) I.setColorAt(i, col.setHex(c[i * 7 % c.length])); }); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; g.add(I); return I; }, lac = () => new T.MeshPhysicalMaterial({ roughness: .35, clearcoat: 1, clearcoatRoughness: .1 });
    inst(H.body(), lac(), HB); inst(H.hair(), new T.MeshStandardMaterial({ roughness: .6 }), HH); inst(H.saddle(), lac(), HS); inst(H.trim(), gold); inst(K.once('hs-pole', () => { const pb = new K.Batch(); pb.add(K.cyl(.024, .024, 3.2, 16), gold); for (let i = 0; i < 26; i++) pb.add(new T.TorusGeometry(.024, .006, 6, 14), gold, [0, -1.5 + i * .12, 0], [Math.PI / 2 + .35, 0, 0]); return pb.build(new T.Group()).children[0].geometry; }), gold, null, DECK + 1.62, .24);
    return { st, g };
  };
  /* Rider sitting astride. The seat is the origin. */
  LAB.rider = f => { const p = f(), g = new T.Group(), body = p.g.children[0]; body.position.y = .09; [2, 3].forEach((k, i) => { const th = body.children[k], s = i ? -1 : 1; th.rotation.set(-s * .62, 0, .75, 'XYZ'); th.children[1].rotation.set(s * .45, 0, -1.25); }); p.arms.forEach(a => { a.up.rotation.set(a.s * .12, 0, .95); a.fo.rotation.set(0, 0, .5); }); p.g.scale.setScalar(.78); g.add(p.g); return g; };
})();

/* ===== models/orbit ===== */
/* Earth with real coastlines, a space station and a navigation satellite. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  LAB.earth = R => {
    const g = new T.Group(), W = 2048, map = K.canvasTex(W, W / 2, (c, w, h) => {
      const px = (lon, lat) => [(lon + 180) / 360 * w, (90 - lat) / 180 * h], r = K.rng(3); let q = c.createLinearGradient(0, 0, 0, h); [[0, '#2b5d84'], [.25, '#12487c'], [.5, '#0d4a86'], [.75, '#0f4176'], [1, '#2b5d84']].forEach(s => q.addColorStop(...s)); c.fillStyle = q; c.fillRect(0, 0, w, h);
      const path = new Path2D(); for (const off of [-360, 0, 360]) for (const ring of LAB.LAND.split(',')) { // three copies, so land that crosses 180 degrees is complete
        const v = ring.split(' '); let x = 0, y = 0; for (let i = 0; i < v.length; i += 2) { x += +v[i]; y += +v[i + 1]; const p = px(x / 5 + off, y / 5); i ? path.lineTo(...p) : path.moveTo(...p); } path.closePath(); }
      c.strokeStyle = 'rgba(90,170,200,.35)'; c.lineWidth = 9; c.stroke(path); c.save(); c.clip(path, 'evenodd'); q = c.createLinearGradient(0, 0, 0, h); [[0, '#f4f7fa'], [.1, '#e4ebee'], [.15, '#8b9078'], [.24, '#4e6b3b'], [.36, '#7a8248'], [.43, '#7d8a45'], [.5, '#2f6a33'], [.58, '#4a7a3a'], [.68, '#8a8350'], [.78, '#6b7f4d'], [.83, '#f4f7fa'], [1, '#ffffff']].forEach(s => q.addColorStop(...s)); c.fillStyle = q; c.fillRect(0, 0, w, h);
      const blob = (lon, lat, a, b, col) => { const [x, y] = px(lon, lat); c.save(); c.translate(x, y); c.scale(a / 360 * w, b / 180 * h); const k = c.createRadialGradient(0, 0, 0, 0, 0, 1); k.addColorStop(0, col); k.addColorStop(.6, col); k.addColorStop(1, col.replace('1)', '0)')); c.fillStyle = k; c.fillRect(-1, -1, 2, 2); c.restore(); }, sand = 'rgba(205,172,112,1)'; [[5, 23, 30, 10], [28, 23, 16, 9], [47, 23, 13, 11], [58, 32, 10, 7], [133, -25, 17, 9], [103, 41, 17, 7], [66, 42, 12, 6], [-111, 33, 9, 8], [21, -24, 9, 7], [-69, -24, 4, 9]].forEach(b => blob(...b, sand)); blob(-42, 73, 26, 13, 'rgba(246,249,252,1)'); [[84, 33, 14, 5], [-72, -14, 5, 11], [10, 46, 6, 2]].forEach(b => blob(...b, 'rgba(140,122,96,1)'));
      for (let i = 0; i < 26000; i++) { const v = r() > .5 ? 255 : 0; c.fillStyle = `rgba(${v},${v},${v},${r() * .1})`; const s = 2 + r() * 7; c.fillRect(r() * w, r() * h, s, s * .7); } c.restore();
    });
    const cl = K.canvasTex(1024, 512, (c, w, h) => {
      const r = K.rng(19), L = [8, 16, 32, 64, 128].map(n => { const a = new Float32Array(n * (n / 2 + 1)); for (let i = 0; i < a.length; i++) a[i] = r(); return [n, a]; }), im = c.createImageData(w, h), sm = t => t * t * (3 - 2 * t);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0, am = .5; const wx = x + 26 * Math.sin(y * .045 + Math.sin(x / w * K.TAU * 3) * 1.4); for (const [n, a] of L) { const fx = (wx / w * n % n + n) % n, fy = y / h * n / 2, i = fx | 0, j = fy | 0, u = sm(fx - i), t = sm(fy - j), i2 = (i + 1) % n; v += am * ((a[j * n + i] * (1 - u) + a[j * n + i2] * u) * (1 - t) + (a[(j + 1) * n + i] * (1 - u) + a[(j + 1) * n + i2] * u) * t); am *= .55; } const lat = Math.abs(y / h - .5) * 180, bias = .07 * Math.cos(lat * .105), k = (y * w + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = 235 * K.smooth((v + bias - .61) / .2); } c.putImageData(im, 0, 0);
    });
    g.add(K.mesh(new T.SphereGeometry(R, 96, 64), new T.MeshPhysicalMaterial({ map, roughness: .62, clearcoat: .25, clearcoatRoughness: .4, envMapIntensity: .35 }), null, null, false)); const cm = K.mesh(new T.SphereGeometry(R * 1.012, 96, 64), new T.MeshStandardMaterial({ map: cl, transparent: true, roughness: 1, envMapIntensity: .3, depthWrite: false }), null, null, false); g.add(cm);
    const at = new T.Mesh(new T.SphereGeometry(R * 1.09, 64, 48), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending, vertexShader: 'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;void main(){float k=pow(clamp(-dot(normalize(n),normalize(v)),0.,1.)*2.35,2.6);gl_FragColor=vec4(vec3(.16,.42,1.)*k*.9,1.);}' })), o = new T.Group(); o.add(g, at); return { g: o, spin: a => { g.rotation.y = a; cm.rotation.y = a * .04; } };
  };
  LAB.stars = R => { const r = K.rng(77), P = [], C = [], n = 1500; for (let i = 0; i < n; i++) { const z = 2 * r() - 1, a = r() * K.TAU, q = Math.sqrt(1 - z * z), b = .25 + .75 * Math.pow(r(), 3), t = r(); P.push(R * q * Math.cos(a), R * z, R * q * Math.sin(a)); C.push(b * (.8 + .2 * t), b * .9, b * (1.05 - .25 * t)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const p = new T.Points(g, new T.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, depthWrite: false })); p.frustumCulled = false; return p; };
  const cells = () => K.once('cells', () => new T.MeshPhysicalMaterial({ map: K.canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#c9a24a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const q = c.createLinearGradient(i * 64, j * 64, i * 64 + 64, j * 64 + 64); q.addColorStop(0, '#1c3f86'); q.addColorStop(1, '#0b1f4d'); c.fillStyle = q; c.fillRect(i * 64 + 3, j * 64 + 3, 58, 58); } }), roughness: .25, metalness: .4, clearcoat: 1, side: T.DoubleSide }));
  const panel = (g, w, l, p, rot) => g.add(K.mesh(new T.BoxGeometry(w, .012, l), cells(), p, rot, false));
  const foil = () => K.once('foilsat', () => new T.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: .32 }));
  /* Models point along +x, their direction of travel. */
  LAB.station = () => {
    const g = new T.Group(), b = new K.Batch(), w = M.paint(0xe9edf0), al = M.metal(0xc3c9cd, .35), dk = M.dark(), mod = (r, L) => K.xlathe([[0, 0], [r * .55, 0], [r, r * .35], [r, L * .33], [r * 1.05, L * .34], [r * 1.05, L * .37], [r, L * .38], [r, L - r * .35], [r * .55, L], [0, L]], 36);
    b.add(mod(.2, .9), w, [.1, 0, 0]).add(mod(.2, .85), w, [-.8, 0, 0]).add(mod(.16, .6), foil(), [-1.42, 0, 0]).add(mod(.13, .32), dk, [1.0, 0, 0]).add(K.zlathe([[0, -.75], [.1, -.75], [.17, -.68], [.17, .68], [.1, .75], [0, .75]], 32), w, [.62, 0, 0]).add(K.lathe([[0, -.42], [.1, -.42], [.16, -.36], [.16, 0], [0, 0]], 32), w, [-.3, -.12, 0]);
    for (const y of [.02, .2]) for (const x of [-.09, .09]) b.add(K.box(.022, .022, 4.6), al, [x, .24 + y, 0]); for (let i = 0; i < 23; i++) { const z = -2.3 + i * .2; K.rod(b, al, [-.09, .26, z], [.09, .44, z + .2 > 2.3 ? z : z + .2], .008, 5); K.rod(b, al, [.09, .26, z], [-.09, .44, z], .008, 5); }
    for (const s of [1, -1]) { for (const z of [1.55, 2.15]) for (const x of [-1, 1]) panel(g, 1.35, .42, [x * .84, .35, s * z], [0, 0, .12]); for (const z of [1.55, 2.15]) b.add(K.cyl(.03, .03, 2.9, 10).rotateZ(Math.PI / 2 + .12), al, [0, .35, s * z]); b.add(K.box(.5, .012, .3), M.satin(0xf4f6f8), [-.32, .32, s * .7], [0, 0, .5]); }
    b.add(K.lathe([[0, 0], [.09, .02], [.15, .07], [.14, .07], [0, .03]], 24), M.satin(0xf4f6f8), [.35, .52, .3]).add(new T.SphereGeometry(.03, 10, 8), M.glow(0xff2a22, 2), [1.32, 0, 0]).build(g); return g;
  };
  LAB.navSat = () => {
    const g = new T.Group(), b = new K.Batch(), al = M.metal(0xc3c9cd, .35); b.add(K.rbox(.8, .75, .7, .03), foil()).add(K.rbox(.82, .5, .4, .02), M.satin(0xe9edf0)).add(K.xlathe([[0, 0], [.09, 0], [.14, .16], [.12, .16], [0, .04]], 24), M.metal(0x6d6259, .4), [-.56, 0, 0]).add(new T.SphereGeometry(.03, 10, 8), M.glow(0x2ee06a, 2), [.42, .3, .2]); for (let i = 0; i < 9; i++) b.add(K.cyl(.05, .05, .24, 14).rotateX(Math.PI / 2), M.satin(0xf4f6f8), [-.22 + i % 3 * .22, -.22 + (i / 3 | 0) * .22, -.44]);
    for (const s of [1, -1]) { b.add(K.cyl(.025, .025, .5, 10), al, [0, s * .6, 0]); for (let k = 0; k < 3; k++) g.add(K.mesh(new T.BoxGeometry(.72, .62, .015), cells(), [0, s * (1.12 + k * .66), 0], [0, .5, 0], false)); } b.build(g); return g;
  };
})();

/* ===== models/air-table ===== */
/* Air table: jets of air lift the puck, so it glides almost without friction. Metres. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  LAB.airTable = (root, HX, HZ, R) => {
    const b = new K.Batch(), nv = M.paint(0x0a3058), al = M.metal(0xb9c0c6, .3), W = 2 * HX, D = 2 * HZ, px = 2048 / W;
    const tx = K.canvasTex(2048, Math.round(D * px), (c, w, h) => {
      c.fillStyle = '#f3f7fb'; c.fillRect(0, 0, w, h); c.fillStyle = '#c3d0de'; for (let x = .02; x < W; x += .04) for (let y = .02; y < D; y += .04) { c.beginPath(); c.arc(x * px, y * px, 2.1, 0, 7); c.fill(); }
      c.translate(w / 2, h / 2); c.strokeStyle = '#1f74d6'; c.lineWidth = 5; c.setLineDash([16, 11]); c.beginPath(); c.arc(0, 0, R * px, 0, 7); c.stroke(); c.setLineDash([]);
      c.font = '700 40px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let a = 0; a < 360; a += 15) { const q = K.rad(a), k = a % 30 === 0, e = Math.cos(q), f = -Math.sin(q); c.strokeStyle = '#0a3058'; c.lineWidth = k ? 5 : 3; c.beginPath(); c.moveTo(e * (R - .045) * px, f * (R - .045) * px); c.lineTo(e * (R - (k ? .09 : .07)) * px, f * (R - (k ? .09 : .07)) * px); c.stroke(); if (k) { c.fillStyle = '#0a3058'; c.fillText(a + '°', e * (R - .145) * px, f * (R - .135) * px); } }
    }); root.add(K.mesh(new T.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ map: tx, color: 0xe6e6e6, roughness: .35, clearcoat: .6, clearcoatRoughness: .2, envMapIntensity: .6 }), [0, .001, 0], null, false));
    b.add(K.rbox(W + .16, .12, D + .16, .02), nv, [0, -.061, 0]); for (const s of [1, -1]) { b.add(K.rbox(W + .16, .07, .06, .018, 3), nv, [0, .022, s * (HZ + .05)]).add(K.rbox(.06, .07, D + .16, .018, 3), nv, [s * (HX + .05), .022, 0]).add(K.box(W, .006, .006), M.glow(0x57c1ff, 1.2), [0, .05, s * (HZ + .022)], [0, 0, 0], [1, 1, 1], true).add(K.box(.006, .006, D), M.glow(0x57c1ff, 1.2), [s * (HX + .022), .05, 0], [0, 0, 0], [1, 1, 1], true); for (const z of [1, -1]) b.add(K.cyl(.05, .035, .3, 28), al, [s * (HX - .12), -.26, z * (HZ - .12)]).add(K.cyl(.06, .065, .03, 28), M.rubber(), [s * (HX - .12), -.42, z * (HZ - .12)]); }
    b.add(K.rbox(.5, .2, .3, .03, 3), M.satin(0xe9edf2), [0, -.24, HZ - .25]); for (let i = 0; i < 7; i++) b.add(K.box(.4, .008, .004), M.dark(), [0, -.31 + i * .022, HZ - .098]); b.add(K.rbox(W + .6, .1, D + .34, .03), M.satin(0x0a3058), [0, -.49, 0]).add(K.box(W + .5, .006, .005), M.glow(0xffc20e, .9), [0, -.5, HZ + .172], [0, 0, 0], [1, 1, 1], true);
    b.add(K.lathe([[0, 0], [.075, 0], [.075, .012], [.05, .03], [.03, .04], [.026, .075], [0, .078]], 44), M.paint(0x1f5fa8), [0, .001, 0]); b.build(root);
  };
  LAB.puck = () => { const g = new T.Group(), b = new K.Batch(); b.add(K.lathe([[0, .004], [.052, .004], [.058, .009], [.058, .022], [.05, .028], [.04, .028], [.036, .022], [0, .022]], 56), M.paint(0xdc143c)).add(K.lathe([[0, .022], [.016, .022], [.014, .036], [.019, .05], [.014, .06], [0, .062]], 32), M.metal(0xc9a24a, .28)).add(new T.TorusGeometry(.05, .003, 8, 48), M.glow(0xffd98a, 1.2), [0, .028, 0], [Math.PI / 2, 0, 0]); return b.build(g); };
  LAB.goal = W => { const g = new T.Group(), b = new K.Batch(), c = M.paint(0x2e9e5b), gl = M.glow(0x2ee06a, 1.5); for (const s of [1, -1]) b.add(K.cyl(.013, .016, .2, 20), c, [s * W, .1, .02]).add(new T.SphereGeometry(.019, 16, 12), gl, [s * W, .21, .02]); b.add(K.rbox(2 * W, .02, .02, .006), c, [0, .185, .02]).add(K.box(2 * W - .02, .003, .1), gl, [0, .003, .06], [0, 0, 0], [1, 1, 1], true).add(K.rbox(2 * W, .1, .02, .006), M.glass(0x7fe0a4, .45), [0, .075, -.005]); return b.build(g); };
})();

/* ===== models/bar ===== */
(function () {
  const K = LAB.kit, M = K.mat;
  /* Bar that grows along the track with the distance covered */
  K.bar = (color, x0, y, z, h = .05, d = .14) => { const m = K.mesh(K.box(1, h, d).translate(.5, 0, 0), M.glow(color, .7), [x0, y, z], null, false); m.len = (L, from = x0) => { m.visible = L > .004; m.position.x = from; m.scale.x = Math.max(.001, L); }; return m; };
})();


/* ===== tabs/1-going-round ===== */
/* Tab 1: a racing car on a round track. Equal distances in equal times. */
(function () {
  const K = LAB.kit, F = LAB.fmt, R = 4, RM = 30, C = 2 * Math.PI * RM, A0 = -Math.PI / 2, DT = 2, COL = [0xdc143c, 0xffb300];
  LAB.tabs.push({
    nav: 'Going round', title: 'What is uniform circular motion?', table: true, tableTitle: 'Distance covered every 2 s', hold: 3.5,
    explain: 'An object is in uniform circular motion when it moves along a circle at constant speed. It covers equal distances along the circle in equal times.',
    params: [
      { key: 'm', type: 'choice', label: 'Motion of the car', def: 'u', physical: true, options: [{ v: 'u', label: 'Constant speed' }, { v: 'n', label: 'Speeding up' }] },
      { key: 'T', type: 'range', label: 'Time for one lap', min: 8, max: 16, step: 2, dec: 0, unit: 's', def: 12, physical: true },
      { key: 'time', type: 'time', label: 'Clock (drag to scrub)', min: 0, max: 16, step: .05, dec: 1, unit: 's' }
    ],
    reads: [{ k: 'd', label: 'Distance along the track', c: 'amber' }, { k: 's', label: 'Displacement (size)' }, { k: 'v', label: 'Speed now', c: 'cyan' }, { k: 'a', label: 'Part of the lap done' }],
    steps: ['Press Start. A cone is placed on the track side every 2 seconds.', 'Compare the red and gold parts of the path. Are they equal in length?', 'Choose Speeding up. What happens to the gaps between the cones?', 'After one full lap, compare the distance with the displacement.'],
    remember: ['Uniform circular motion = circular path + constant speed.', 'Equal times give equal distances along the circle.', 'After one full turn, the distance is 2πr but the displacement is zero.', 'Moving in a circle is not enough. If the speed changes, the motion is not uniform.'],
    auto: [
      { set: { m: 'u', T: 12 }, say: 'Constant speed: the cones are evenly spaced.' },
      { set: { m: 'n', T: 12 }, say: 'Speeding up: the gaps grow. This is not uniform circular motion.' },
      { set: { m: 'u', T: 8 }, say: 'A faster lap: longer gaps, but still equal.' }
    ],
    note: 'Track radius: 30 m. The car is drawn larger than the track scale.',
    build() {
      const { scene, root } = LAB.engine.stage(20); LAB.raceRing(root, R);
      const car = LAB.raceCar(); car.g.scale.setScalar(.235); root.add(car.g); const fw = [1, 2].map(i => car.g.children[i]); fw.forEach(w => { w.rotation.order = 'YXZ'; });
      const arcs = [], cones = []; for (let i = 0; i < 8; i++) { const a = K.flat(COL[i % 2], .05, .035, 90); root.add(a); arcs.push(a); } for (let i = 0; i <= 8; i++) { const c = LAB.cone(); c.scale.setScalar(1.15); root.add(c); cones.push(c); }
      const rod = K.link(K.mat.glow(0x0b4fb3, .7), .022); root.add(rod);
      const s = LAB.timed({
        scene, root, tmax: 12, cam: { target: [0, -.1, .25], dir: [0, .95, 1], w: 13.4, h: 10.4, min: .22, max: 1.35, floor: 0, wNarrow: 12.4 },
        u: (t = s.t) => { const q = t / s.P.T; return s.P.m === 'u' ? q : .3 * q + .7 * q * q; }, v: () => C / s.P.T * (s.P.m === 'u' ? 1 : .3 + 1.4 * s.t / s.P.T), a: t => A0 + K.TAU * s.u(t), n: () => s.P.T / DT,
        reset() { s.tmax = s.P.T; s.restart(); },
        sync() {
          const a = s.a(), p = K.polar(R, a, .012); car.g.position.set(...p); car.g.rotation.y = a + Math.PI / 2; car.pose(s.u() * C, 0); fw.forEach(w => { w.rotation.y = .14; }); rod.put([0, .1, 0], K.polar(R, a, .1));
          arcs.forEach((o, i) => { const t0 = i * DT; if (i < s.n() && s.t > t0) o.arc(R, s.a(t0), s.a(Math.min(s.t, t0 + DT))); else o.visible = false; });
          cones.forEach((c, i) => { const t = i * DT; c.visible = i < s.n() + 1 && t <= s.t + 1e-6 && (i > 0 && i < s.n() || i === 0); c.position.set(...K.polar(R + .88, s.a(t), .01)); });
        },
        clock: () => 't = ' + F(s.t) + ' s',
        read() {
          const d = s.u() * C, sz = 2 * RM * Math.abs(Math.sin(Math.PI * s.u())), rows = [], un = s.P.m === 'u'; for (let i = 0; i < s.n(); i++) { const t = (i + 1) * DT; rows.push([`${i * DT} s to ${t} s`, t <= s.t + 1e-6 ? F((s.u(t) - s.u(t - DT)) * C) + ' m' : '…']); }
          const vd = !s.t ? ['info', 'Ready at the start line', 'One lap is 2π × 30 m = 188.5 m.'] : s.done ? un ? ['rest', 'Uniform circular motion', 'Every 2 s the car covered the same distance along the circle.'] : ['info', 'Circular, but not uniform', 'The car covered a longer distance in every 2 s, so its speed was not constant.'] : un ? ['rest', `Constant speed: ${F(s.v())} m/s`, 'Each coloured part of the path has the same length.'] : ['info', `Speed is changing: ${F(s.v())} m/s now`, 'Each coloured part of the path is longer than the one before.'];
          return { r: { d: F(d) + ' m', s: F(s.done ? 0 : sz) + ' m', v: F(s.v()) + ' m/s', a: F(s.u() * 360, 0) + '° of 360°' }, verdict: vd, table: { head: ['Time', { t: 'Distance along the circle', c: 'amber' }], rows } };
        }
      });
      s.labels = [{ cls: 'cyan', text: () => F(s.v()) + ' m/s', at: v => v.set(...K.polar(R, s.a(), .32)), lift: 14, pr: 5 }, { text: 'r = 30 m', at: v => v.set(...K.polar(R * .55, s.a(), .1)), lift: 6, pr: 1 }].concat([1, 2, 3, 4, 5, 6, 7].map(i => ({ text: i * DT + ' s', show: () => cones[i].visible, at: v => v.set(...K.polar(R + .88, s.a(i * DT), .3)), lift: 3, pr: 2 })));
      return s;
    }
  });
})();

/* ===== tabs/2-direction ===== */
/* Tab 2: a Ferris wheel. The velocity points along the tangent, so its direction changes all the time. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, R = 3, RM = 12, HY = 3.85, N = 10, X = -1.35, A0 = -Math.PI / 2, VS = .42, DROP = .3, DX = 4.35, DY = 3.75;
  const WORD = ['right', 'up and right', 'up', 'up and left', 'left', 'down and left', 'down', 'down and right'];
  LAB.tabs.push({
    nav: 'Direction', title: 'The velocity keeps turning', hold: 3.5,
    explain: 'Velocity has a size (the speed) and a direction. On a circle, the velocity points along the tangent: the straight line that just touches the circle at that point.',
    params: [
      { key: 'T', type: 'range', label: 'Time for one turn', min: 20, max: 60, step: 10, dec: 0, unit: 's', def: 30, physical: true },
      { key: 'w', type: 'choice', label: 'Turning direction', def: 1, physical: true, options: [{ v: 1, label: 'Anticlockwise' }, { v: -1, label: 'Clockwise' }] },
      { key: 'g', type: 'choice', label: 'Keep arrows on the path', def: 1, physical: false, options: [{ v: 1, label: 'Show' }, { v: 0, label: 'Hide' }] },
      { key: 'time', type: 'time', label: 'Clock (drag to scrub)', min: 0, max: 60, step: .1, dec: 1, unit: 's' }
    ],
    reads: [{ k: 'v', label: 'Speed (size of velocity)', c: 'cyan' }, { k: 'd', label: 'Direction of velocity', c: 'amber' }, { k: 'p', label: 'Position of the red cabin' }, { k: 'a', label: 'Angle between velocity and radius' }],
    steps: ['Press Start and follow the red cabin and its blue arrow.', 'Watch the dial. The arrow turns, but does its length change?', 'Pause at the top and at the bottom. Compare the two directions.', 'Change the turning direction. What happens to every arrow?'],
    remember: ['The velocity is along the tangent, at 90° to the radius.', 'The speed stays constant, but the direction of the velocity changes at every point.', 'So in uniform circular motion the velocity is not constant.'],
    auto: [
      { set: { T: 30, w: 1, g: 1 }, say: 'Every arrow has the same length but a different direction.' },
      { set: { T: 20, w: 1, g: 1 }, say: 'A faster wheel: longer arrows, still along the tangent.' },
      { set: { T: 30, w: -1, g: 1 }, say: 'Turning clockwise: every arrow is reversed.' }
    ],
    note: 'Wheel radius: 12 m. Shown 4 times faster than real time.',
    build() {
      const { scene, root } = LAB.engine.stage(14), b = new K.Batch(), L = 13.4; K.base(b, L, -2.3, 2.3, 0); b.add(K.box(L - .1, .05, 4.5), M.grass(), [0, .005, 0]).add(K.rbox(5.6, .05, 2.9, .02), M.concrete(0xb3b8bb), [X, .03, 0]).add(K.rbox(1.6, .12, 1.3, .03), M.wood(), [X, .1, .1]).add(K.rbox(L - .1, .03, .75, .01), M.concrete(0xc9c2b2), [0, .025, 1.75]); for (const x of [-6.1, 2.6]) LAB.lamp(b, x, .03, 1.9, -1, 1.5); LAB.booth(b, -5, .03, .35); b.build(root); root.add(LAB.trees([[-6.1, .02, -1.5, .5], [-4.9, .02, -1.8, .42], [2.1, .02, -1.7, .45], [3.2, .02, -1.9, .36], [6.2, .02, -1.5, .5], [5.3, .02, -1.8, .4]], 5));
      [[LAB.cast.friend, -3.4, 1.65, 0], [LAB.cast.walker, 1.6, 1.8, 3], [LAB.cast.passenger, -4.1, 1.2, -1.2]].forEach(([f, x, z, r]) => { const p = f(); p.g.scale.setScalar(.25); p.g.position.set(x, .045, z); p.g.rotation.y = r; root.add(p.g); });
      const fe = LAB.ferris(R, HY, N); fe.g.position.x = X; root.add(fe.g);
      // dial: the same velocity arrow, moved to one fixed point
      const d = new K.Batch(); d.add(K.zcyl(1.22, 1.22, .06, 90), M.satin(0xf7f9fc), [DX, DY, -.02]).add(new T.TorusGeometry(1.24, .055, 14, 110), M.satin(0x0a3058), [DX, DY, 0]).add(K.cyl(.05, .06, DY - 1.2, 18), M.metal(0xb4bbc0, .32), [DX, (DY - 1.2) / 2, -.05]).add(K.lathe([[0, 0], [.42, 0], [.42, .05], [.1, .12], [0, .12]], 40), M.satin(0x0a3058), [DX, .02, -.05]).add(K.zcyl(.06, .06, .1, 24), M.metal(0xc9a24a, .3), [DX, DY, .05]);
      for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, k = i % 6 ? .07 : .16; d.add(K.box(k, .014, .01), M.satin(0x63758b), [DX + Math.cos(a) * (1.16 - k / 2), DY + Math.sin(a) * (1.16 - k / 2), .016], [0, 0, a]); } d.build(root);
      const path = K.trace(0x63758b, .014, 260, .5), Z = .62, C = [X, HY - DROP, Z], P = (a, z = Z) => [X + R * Math.cos(a), HY - DROP + R * Math.sin(a), z], ar = K.vecUp(K.VEL, .055), da = K.vecUp(K.VEL, .05), gh = []; path.arc(R, 0, K.TAU); path.position.set(C[0], C[1], Z); root.add(path, ar, da);
      for (let i = 0; i < 8; i++) { const g = K.vecUp(0x5b93dc, .034); root.add(g); gh.push(g); } const rad = K.link(M.glow(K.PATH, .7), .022), sq = K.trace(K.PATH, .016, 6); root.add(rad, sq);
      const s = LAB.timed({
        scene, root, tmax: 30, fine: 3, rate: () => 4, cam: { target: [0, 3.55, 0], dir: [.1, .1, 1], w: 13.6, h: 8.3, min: .25, max: 1.3, floor: .3, maxPolar: 1.55 },
        v: () => K.TAU * RM / s.P.T, a: () => A0 + s.P.w * K.TAU * s.t / s.P.T, dir: a => a + s.P.w * Math.PI / 2,
        reset() { s.tmax = s.P.T; s.restart(); },
        sync() {
          const a = s.a(), L = s.v() * VS, p = P(a); fe.pose(a); ar.put(p, s.dir(a), L); da.put([DX, DY, .1], s.dir(a), Math.min(1.05, s.v() * .28)); rad.put([...C.slice(0, 2), Z], p);
          const c = Math.cos(a), q = Math.sin(a), e = s.P.w, k = .22, X1 = -c * k, Y1 = -q * k, X2 = -q * e * k, Y2 = c * e * k; sq.position.set(p[0], p[1], Z); sq.set([[X1, Y1], [X1 + X2, Y1 + Y2], [X2, Y2]]);
          gh.forEach((g, i) => { const b = A0 + s.P.w * i * Math.PI / 4; g.put(P(b, Z - .06), s.dir(b), L * .999); g.visible = !!s.P.g && s.t >= i / 8 * s.P.T + s.P.T * .035; });
        },
        clock: () => 't = ' + F(s.t) + ' s',
        read() {
          const deg = ((s.dir(s.a()) * 180 / Math.PI) % 360 + 360) % 360, w = WORD[Math.round(deg / 45) % 8], h = Math.sin(s.a()), pos = h > .97 ? 'at the top' : h < -.97 ? 'at the bottom' : (Math.cos(s.a()) > 0 ? 'right side' : 'left side') + (Math.abs(h) < .24 ? ', middle' : h > 0 ? ', upper part' : ', lower part');
          return { r: { v: F(s.v(), 2) + ' m/s', d: w, p: pos, a: '90°' }, verdict: !s.t ? ['info', 'Moving ' + w + ' at the bottom', 'The blue arrow shows the velocity of the red cabin.'] : s.done ? ['info', 'Same speed, new direction every moment', 'After one full turn the arrow has turned through 360° and is back to its first direction.'] : ['info', `${F(s.v(), 2)} m/s, ${w}`, 'The size stays the same. The direction is changing, so the velocity is changing.'] };
        }
      });
      s.labels = [{ cls: 'cyan', text: () => 'velocity ' + F(s.v(), 2) + ' m/s', at: v => { const p = P(s.a()), d = s.dir(s.a()), L = s.v() * VS + .5; v.set(p[0] + Math.cos(d) * L, p[1] + Math.sin(d) * L, Z); }, lift: -8, pr: 5 }, { cls: 'amber', text: 'radius', at: v => { const a = s.a(); v.set(X + R * .5 * Math.cos(a), C[1] + R * .5 * Math.sin(a), Z); }, lift: 6, pr: 2 }, { text: 'Velocity dial', at: v => v.set(DX, DY + 1.3, 0), lift: 6, pr: 3 }];
      return s;
    }
  });
})();

/* ===== tabs/3-measure ===== */
/* Tab 3: measure the period with a light gate, then use speed = 2πr ÷ T. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, PER = [0, 3, 2.4, 2, 1.5, 1], G = -Math.PI / 2, LEAD = K.rad(70), CX = 0, CZ = -.17, BX = -.97, BZ = .4;
  LAB.tabs.push({
    nav: 'Measure', title: 'Speed = 2πr ÷ T', table: true, tableTitle: 'Trial record', startLabel: 'Start timing', hold: 4,
    explain: 'In one full turn the ball travels the circumference of its circle, 2πr. The time for one turn is called the period, T. So the speed is v = 2πr ÷ T.',
    params: [
      { key: 'r', type: 'range', label: 'Radius of the circle, r', min: .1, max: .3, step: .05, dec: 2, unit: 'm', def: .2, physical: true },
      { key: 'k', type: 'range', label: 'Motor setting', min: 1, max: 5, step: 1, dec: 0, unit: '', def: 3, physical: true, fmt: v => v + ' of 5' },
      { key: 'n', type: 'choice', label: 'Turns to time', def: 5, physical: true, options: [2, 5, 10].map(v => ({ v, label: String(v) })) },
      { key: 'time', type: 'time', label: 'Step through the trial', min: 0, max: 32, step: .02, dec: 2, unit: 's' }
    ],
    reads: [{ k: 'c', label: 'Circumference, 2πr', c: 'amber' }, { k: 't', label: 'Time for all turns' }, { k: 'T', label: 'Period, T' }, { k: 'v', label: 'Speed, v', c: 'cyan' }],
    steps: ['Set the radius and the motor. Press Start timing.', 'Divide the time on the timer by the number of turns. This is T.', 'Read 2πr on the red strip. Divide it by T to find the speed.', 'Change only the radius and repeat. Then change only the motor.'],
    remember: ['Speed in uniform circular motion: v = 2πr ÷ T.', 'T is the time for one full turn, in seconds.', 'Same period, twice the radius: twice the speed.', 'In a real experiment, timing many turns reduces the effect of small timing errors.'],
    auto: [
      { set: { r: .2, k: 3, n: 2 }, say: 'The red strip is the first circle, rolled out straight. Its length is 2πr.' },
      { set: { r: .3, k: 3, n: 2 }, say: 'Larger circle, same period: the ball must move faster.' },
      { set: { r: .3, k: 5, n: 5 }, say: 'Same circle, shorter period: faster again.' }
    ],
    note: 'Ideal motor: it turns at a perfectly steady rate.',
    build() {
      const { scene, root } = LAB.engine.stage(2.9), b = new K.Batch(); b.add(K.rbox(2.4, .05, 1.2, .012), M.wood(), [0, -.025, 0]).add(K.rbox(2.34, .08, 1.14, .01), M.satin(0x0a3058), [0, -.09, 0]).add(K.box(2.2, .004, .003), M.glow(0xffc20e, .9), [0, -.075, .571], [0, 0, 0], [1, 1, 1], true);
      b.add(K.rbox(.24, .012, .17, .003), M.satin(0x1f5fa8), [-.84, .007, .06], [0, .22, 0]).add(K.box(.225, .004, .158), M.satin(0xf7f9fc), [-.838, .015, .06], [0, .22, 0]).add(K.cyl(.0045, .0045, .15, 6).rotateZ(Math.PI / 2), M.satin(0xffc20e), [-.84, .022, .07], [0, -.3, 0]).add(K.xlathe([[.0045, 0], [0, .016]], 6), M.wood(), [-.768, .022, .0922], [0, -.3, 0]);
      // motor controller
      b.add(K.rbox(.26, .09, .18, .012, 3), M.satin(0xe9edf2), [-.8, .05, -.3]).add(K.rbox(.24, .07, .006, .003), M.satin(0x0a3058), [-.8, .05, -.208]).add(K.zcyl(.022, .024, .02, 32), M.metal(0xc3c9cd, .25), [-.86, .05, -.196]).add(K.rbox(.05, .02, .008, .003), M.satin(0xdc143c), [-.74, .06, -.203]).add(K.box(.05, .006, .004), M.glow(0x2ee06a, 1.5), [-.74, .034, -.204]).add(K.tube([[-.67, .03, -.3], [-.55, .006, -.33], [-.3, .006, -.4], [-.1, .012, CZ - .09]], .0045, 40, 8), M.rubber()).add(K.tube([[.03, .02, CZ + .09], [.2, .006, CZ + .28], [.5, .006, -.02], [.66, .02, -.22]], .0035, 40, 8), M.satin(0x1f74d6)); b.build(root);
      const mat = K.disc(.37, 1024, (c, k) => { c.fillStyle = '#f7f9fc'; c.beginPath(); c.arc(0, 0, .37 * k, 0, 7); c.fill(); c.strokeStyle = '#0a3058'; c.lineWidth = .008 * k; c.beginPath(); c.arc(0, 0, .364 * k, 0, 7); c.stroke(); c.font = `700 ${.03 * k}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const r of [.1, .15, .2, .25, .3]) { c.strokeStyle = '#a9b8c8'; c.lineWidth = .0022 * k; c.beginPath(); c.arc(0, 0, r * k, 0, 7); c.stroke(); const x = Math.cos(.6) * r * k, y = Math.sin(.6) * r * k; c.fillStyle = '#f7f9fc'; c.fillRect(x - .034 * k, y - .017 * k, .068 * k, .034 * k); c.fillStyle = '#0a3058'; c.fillText(r.toFixed(2), x, y); } }, { roughness: .6 }); mat.position.set(CX, .003, CZ); root.add(mat);
      const rig = LAB.armRig(), rg = new T.Group(); rg.position.set(CX, 0, CZ); rg.add(rig.g); root.add(rg); const tm = LAB.bigTimer([['Turns', '#5ee08f'], ['Time', '#ffc20e']]); tm.g.position.set(.8, 0, -.3); tm.g.rotation.set(-.3, -.16, 0, 'YXZ'); tm.g.scale.setScalar(1.05); root.add(tm.g);
      const path = K.flat(K.PATH, .0045, .168, 260), ghost = K.flat(0x1f74d6, .0018, .168, 260), bar = K.bar(K.PATH, BX, .016, BZ, .012, .03); rg.add(path, ghost); root.add(bar);
      const rt = K.canvasTex(2048, 96, (c, w, h) => { c.fillStyle = '#0a3058'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; const px = w / 2.12; c.font = '700 46px system-ui,sans-serif'; c.textAlign = 'center'; for (let i = 0; i <= 40; i++) { const x = (.06 + i * .05) * px, big = i % 5 === 0; c.fillRect(x - 1.5, 0, 3, big ? 34 : i % 2 ? 14 : 20); if (big) c.fillText((i * .05).toFixed(i % 10 ? 2 : 1) + (i === 40 ? ' m' : ''), x - (i === 40 ? 26 : 0), 84); } }); root.add(K.mesh(new T.PlaneGeometry(2.12, .1).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: rt, color: 0xc4c4c4, roughness: .7 }), [BX + 1, .006, BZ + .07], null, false));
            const s = LAB.timed({
        scene, root, tmax: 10, fine: .4, log: [], logged: false, cam: { target: [0, .04, .02], dir: [0, 1.45, 1], w: 2.42, h: 1.3, min: .2, max: 1.35, floor: -.05, wNarrow: 2.3 },
        T: () => PER[s.P.k], t0: () => LEAD / K.TAU * s.T(), a: () => G - LEAD + K.TAU * s.t / s.T(), el: () => K.clamp(s.t - s.t0(), 0, s.P.n * s.T()), n: () => Math.floor(s.el() / s.T() + 1e-6), end: () => s.t >= s.t0() + s.P.n * s.T() - 1e-6,
        reset() { s.tmax = s.t0() + s.P.n * s.T() + .12 * s.T(); s.logged = false; s.restart(); rig.set(s.P.r); ghost.arc(s.P.r, 0, K.TAU); },
        clear() { s.log = []; }, manual() { s.log = []; },
        sync() { rig.pose(s.a()); const e = s.el(), u = Math.min(1, e / s.T()); path.arc(s.P.r, G, G + K.TAU * u); bar.len(K.TAU * s.P.r * u); rig.led.visible = Math.cos(s.a() - G) > .97; tm.set([s.t < s.t0() ? '0' : String(s.n()), F(e, 2) + ' s']); },
        clock: () => !s.t ? 'ready' : s.end() ? 'measured' : s.t < s.t0() ? 'before the gate' : 'timing turn ' + Math.min(s.P.n, s.n() + 1) + ' of ' + s.P.n,
        read() {
          const c = K.TAU * s.P.r, e = s.end(), one = s.el() >= s.T() - 1e-6; return { r: { c: one ? F(c, 3) + ' m' : '…', t: F(s.el(), 2) + ' s', T: e ? F(s.T(), 2) + ' s' : '…', v: e ? F(c / s.T(), 2) + ' m/s' : '…' },
            verdict: !s.t ? ['info', 'Ready', 'The timer starts when the ball first passes the light gate.'] : !e ? ['info', one ? `One turn = 2π × ${F(s.P.r, 2)} m = ${F(c, 3)} m` : 'Rolling out the first turn', one ? 'Now keep timing the turns to find the period.' : 'The red strip grows by exactly the distance that the ball travels.'] : ['rest', `v = ${F(c, 3)} m ÷ ${F(s.T(), 2)} s = ${F(c / s.T(), 2)} m/s`, `T = ${F(s.P.n * s.T(), 2)} s ÷ ${s.P.n} turns = ${F(s.T(), 2)} s.`],
            table: { head: ['r', 'Turns', 'Time', 'T', { t: 'v (m/s)', c: 'cyan' }], rows: s.log.length ? s.log : [['No trials yet', '', '', '', '']] } };
        }
      }, () => { if (s.end() && !s.logged) { s.logged = true; const r = [F(s.P.r, 2) + ' m', String(s.P.n), F(s.P.n * s.T(), 2) + ' s', F(s.T(), 2) + ' s', F(K.TAU * s.P.r / s.T(), 2)], k = r.join(); s.log = s.log.filter(q => q.join() !== k); s.log.unshift(r); s.log.length = Math.min(6, s.log.length); } });
      s.labels = [{ cls: 'amber', text: () => 'Ball, r = ' + F(s.P.r, 2) + ' m', at: v => { const p = K.polar(s.P.r, s.a(), .2); v.set(CX + p[0], p[1], CZ + p[2]); }, lift: 12, pr: 5 }, { text: 'Light gate', at: v => v.set(CX, .03, CZ + .125), lift: -30, pr: 3 }, { cls: 'amber', text: () => s.el() > 0 ? (s.el() >= s.T() - 1e-6 ? '2πr = ' : '') + F(K.TAU * s.P.r * Math.min(1, s.el() / s.T()), 2) + ' m' : '', at: v => v.set(BX + K.TAU * s.P.r * Math.min(1, s.el() / s.T()), .03, BZ), lift: 5, pr: 4 }, { text: 'Motor control', at: v => v.set(-.8, .1, -.3), lift: 12, pr: 1 }];
      return s;
    }
  });
})();

/* ===== tabs/4-compare ===== */
/* Tab 4: two riders on one carousel. Same period, different radius, different speed. */
(function () {
  const K = LAB.kit, M = K.mat, F = LAB.fmt, DECK = .42, RB = 4, A0 = K.rad(-125), VS = .5, CA = 0xdc143c, CB = 0x1f74d6;
  LAB.tabs.push({
    nav: 'Compare', title: 'Same turn, different speeds', table: true, tableTitle: 'Two riders, one carousel', hold: 3.5,
    explain: 'Every horse on a carousel completes a turn in the same time. A horse farther from the centre has a longer circle to travel, so it must move faster.',
    params: [
      { key: 'r', type: 'choice', label: 'Rider A sits at', def: 2, physical: true, options: [2, 3, 4].map(v => ({ v, label: v + ' m' })) },
      { key: 'T', type: 'range', label: 'Period of the carousel, T', min: 6, max: 16, step: 1, dec: 0, unit: 's', def: 10, physical: true },
      { key: 'time', type: 'time', label: 'Clock (drag to scrub)', min: 0, max: 16, step: .05, dec: 1, unit: 's' }
    ],
    reads: [{ k: 'a', label: 'Rider A: distance', c: 'amber' }, { k: 'b', label: 'Rider B: distance', c: 'cyan' }, { k: 'va', label: 'Rider A: speed', c: 'amber' }, { k: 'vb', label: 'Rider B: speed', c: 'cyan' }],
    steps: ['Press Start. Watch the red path of rider A and the blue path of rider B.', 'Do both riders finish the turn at the same moment?', 'Compare the lengths of the two velocity arrows.', 'Move rider A to 4 m. What happens to the two speeds?'],
    remember: ['All points on a turning object have the same period.', 'For the same period, speed is proportional to radius.', 'Twice the radius gives twice the speed.'],
    auto: [
      { set: { r: 2, T: 10 }, say: 'Rider B is twice as far out and moves twice as fast.' },
      { set: { r: 3, T: 10 }, say: 'Rider A moves outwards: a longer path in the same time.' },
      { set: { r: 4, T: 10 }, say: 'Equal radius, equal speed. Only the directions differ.' },
      { set: { r: 2, T: 6 }, say: 'A shorter period makes both riders faster. B is still twice as fast as A.' }
    ],
    note: 'Rider B always sits at 4 m. The horses stay at one height, and the roof is cut away.',
    build() {
      const { scene, root } = LAB.engine.stage(20), b = new K.Batch(); K.roundBase(b, 6.4, 0, .5); b.build(root); const gd = K.disc(6.33, 1024, (c, k) => { c.fillStyle = '#5c8a4b'; c.beginPath(); c.arc(0, 0, 6.33 * k, 0, 7); c.fill(); const r = K.rng(6); for (let i = 0; i < 9000; i++) { const v = r() > .5 ? 255 : 0; c.fillStyle = `rgba(${v},${v},${v},${r() * .1})`; c.fillRect((r() - .5) * 13 * k, (r() - .5) * 13 * k, 2.5, 2.5); } c.fillStyle = '#c9c2b2'; c.beginPath(); c.arc(0, 0, 5.75 * k, 0, 7); c.fill(); }); gd.position.y = .004; root.add(gd);
      const car = LAB.carousel([[2, 4], [3, 6], [4, 8]], DECK); root.add(car.st, car.g); root.add(LAB.trees([[-4.6, 0, -4.1, .62], [4.7, 0, -4.0, .66], [-5.5, 0, -2.6, .45], [5.6, 0, -2.5, .48], [-3.2, 0, -5.2, .5], [3.1, 0, -5.25, .48]], 5));
      const rA = LAB.rider(LAB.cast.student), rB = LAB.rider(() => LAB.person({ skin: 0xf0c4a2, hair: 0x7b4a22, top: 0x1f74d6, bottom: 0x3a3f4c, shoes: 0x2b2f36 })), Y = DECK + .95 + .24, sit = (g, r, a) => { g.position.set(...K.polar(r, a, Y)); g.rotation.y = a + Math.PI / 2; }; car.g.add(rA, rB);
      const pa = K.flat(CA, .05, DECK + .05), pb = K.flat(CB, .05, DECK + .05), va = K.vec(CA, .06), vb = K.vec(CB, .06), la = K.link(M.glow(CA, .7), .024), lb = K.link(M.glow(CB, .7), .024); root.add(pa, pb, va, vb, la, lb);
      const s = LAB.timed({
        scene, root, tmax: 10, cam: { target: [0, 1.05, .2], dir: [0, .85, 1], w: 13.2, h: 10.4, min: .22, max: 1.35, floor: .2, wNarrow: 12 },
        oa: () => s.P.r === RB ? Math.PI : 0, a: () => A0 + K.TAU * s.t / s.P.T, v: r => K.TAU * r / s.P.T,
        reset() { s.tmax = s.P.T; s.restart(); sit(rA, s.P.r, s.oa()); sit(rB, RB, 0); },
        sync() {
          const a = s.a(), o = a + s.oa(), r = s.P.r, H = DECK + .09, YV = DECK + 2.42; car.g.rotation.y = a; pa.arc(r, A0 + s.oa(), o); pb.arc(RB, A0, a); const A = K.polar(r, o, YV), B = K.polar(RB, a, YV);
          const out = (p, k) => { const l = Math.hypot(p[0], p[2]); return [p[0] * (l + k) / l, p[1], p[2] * (l + k) / l]; }; va.put(out(A, 0), o + Math.PI / 2, s.v(r) * VS); vb.put(out(B, 0), a + Math.PI / 2, s.v(RB) * VS); lb.put([0, H, 0], K.polar(RB, a, H)); la.put([0, H + .03, 0], K.polar(r, o, H + .03));
        },
        clock: () => 't = ' + F(s.t) + ' s',
        read() {
          const r = s.P.r, k = RB / r, row = (n, q) => [n, q + ' m', F(K.TAU * q) + ' m', s.P.T + ' s', F(s.v(q), 2) + ' m/s'], f = s.t / s.P.T;
          return { r: { a: F(K.TAU * r * f) + ' m', b: F(K.TAU * RB * f) + ' m', va: F(s.v(r), 2) + ' m/s', vb: F(s.v(RB), 2) + ' m/s' }, verdict: k === 1 ? ['rest', 'Same radius, same speed', 'The riders are on opposite sides, so their velocities point in opposite directions.'] : ['info', `B is ${F(k, k % 1 ? 2 : 0)} times as fast as A`, s.done ? 'Both riders finished one full turn at the same moment.' : `B is also ${F(k, k % 1 ? 2 : 0)} times as far from the centre.`], table: { head: ['', 'Radius', 'One turn', 'T', 'Speed'], rows: [row('A', r), row('B', RB)] } };
        }
      });
      const at = (r, o) => v => { const a = s.a() + o(), p = K.polar(r, a, DECK + 2.42); v.set(p[0] + Math.sin(a) * .5, p[1], p[2] + Math.cos(a) * .5); }; s.labels = [{ cls: 'amber', text: () => 'A: ' + F(s.v(s.P.r), 2) + ' m/s', at: v => at(s.P.r, s.oa)(v), lift: 6, pr: 4 }, { cls: 'cyan', text: () => 'B: ' + F(s.v(RB), 2) + ' m/s', at: at(RB, () => 0), lift: 6, pr: 5 }];
      return s;
    }
  });
})();

/* ===== tabs/5-acceleration ===== */
/* Tab 5: a satellite in a circular orbit. The velocity changes direction, so the motion is accelerated. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, RE = 1.62, Q = -Math.PI / 2, LEAD = K.rad(35), GX = 4.35;
  const SAT = { s: { n: 'Space station', r: 6791, v: 7.66, R: 2.75, make: LAB.station, sc: .3 }, n: { n: 'Navigation satellite', r: 26560, v: 3.87, R: 3.75, make: LAB.navSat, sc: .42 } };
  for (const k in SAT) SAT[k].T = 2 * Math.PI * SAT[k].r / SAT[k].v / 60; // minutes
  LAB.tabs.push({
    nav: 'Acceleration', title: 'Constant speed, yet accelerating', table: true, tableTitle: 'Velocity at A and at B', hold: 4,
    explain: 'Acceleration is the rate of change of velocity. In uniform circular motion the speed is constant, but the direction of the velocity changes. So the object is accelerating.',
    params: [
      { key: 's', type: 'choice', label: 'Satellite', def: 's', physical: true, options: [{ v: 's', label: 'Space station' }, { v: 'n', label: 'Navigation satellite' }] },
      { key: 'g', type: 'range', label: 'Angle from A to B', min: 10, max: 60, step: 10, dec: 0, unit: '°', def: 60, physical: true, fmt: v => v + '°' },
      { key: 'time', type: 'time', label: 'Clock (drag to scrub)', min: 0, max: 800, step: .5, dec: 1, unit: 'min' }
    ],
    reads: [{ k: 'v', label: 'Speed now', c: 'cyan' }, { k: 'c', label: 'Change in speed, A to B' }, { k: 'd', label: 'Change in velocity, A to B', c: 'amber' }, { k: 'a', label: 'Average acceleration', c: 'amber' }],
    steps: ['Press Start. Blue arrows record the velocity at A and at B.', 'Look at the triangle. Both blue arrows start from one point. The red arrow joins their tips.', 'Find the same red arrow on the orbit. Where does it point?', 'Make the angle smaller. Does the red arrow still point to the centre?'],
    remember: ['A change of direction is a change of velocity, even if the speed is constant.', 'Uniform circular motion is accelerated motion.', 'The change in velocity, and so the acceleration, points towards the centre of the circle.'],
    auto: [
      { set: { s: 's', g: 60 }, say: 'Same speed at A and B, but a different velocity.' },
      { set: { s: 's', g: 20 }, say: 'Points closer together: the change is smaller and still points to the centre.' },
      { set: { s: 'n', g: 60 }, say: 'A higher, slower satellite has a smaller acceleration.' }
    ],
    note: 'Speeds and times are real. Sizes and distances are not to scale, and the orbits are drawn as exact circles.',
    build() {
      const { scene, root } = LAB.engine.stage(12, { space: true }), sun = new T.DirectionalLight(0xfff4e2, 2.5); sun.position.set(-7, 5, 8); scene.add(sun, new T.HemisphereLight(0x8fb4e8, 0x0a1020, .16)); root.add(LAB.stars(90));
      const ea = LAB.earth(RE); ea.g.rotation.set(K.rad(-46), 0, K.rad(-16)); root.add(ea.g);
      const mod = {}, orb = K.flat(0x5f8fd0, .012, 0, 260, .8), done = K.flat(0xffc20e, .024, 0, 260, .9), ar = K.vec(0x4f9dff, .042), v1 = K.vec(0x4f9dff, .042), v2 = K.vec(0x4f9dff, .042), dv = K.vec(0xff2b50, .042), t1 = K.vec(0x4f9dff, .035), t2 = K.vec(0x4f9dff, .035), t3 = K.vec(0xff2b50, .035), dots = [0, 1].map(() => K.mesh(new T.SphereGeometry(.075, 20, 14), M.glow(0xffffff, 1.1), null, null, false)), cl = K.link(M.glow(0x9fb3cc, .5), .008), hub = K.mesh(new T.SphereGeometry(.05, 14, 10), M.glow(0xffc20e, 1), [GX, 0, 0], null, false);
      for (const k in SAT) { mod[k] = SAT[k].make(); mod[k].scale.setScalar(SAT[k].sc); root.add(mod[k]); } root.add(orb, done, ar, v1, v2, dv, t1, t2, t3, ...dots, cl, hub);
      const s = LAB.timed({
        scene, root, tmax: 90, fine: 10, cam: { target: [.75, 0, .35], dir: [0, 1.25, 1], w: 10.6, h: 7.4, min: .25, max: 1.5, maxPolar: 2.2 }, rate: () => s.S().T / 15,
        S: () => SAT[s.P.s], G: () => K.rad(s.P.g), tA: () => LEAD / K.TAU * s.S().T, tB: () => (LEAD + s.G()) / K.TAU * s.S().T, a: () => Q - s.G() / 2 - LEAD + K.TAU * s.t / s.S().T, dv: () => 2 * s.S().v * Math.sin(s.G() / 2),
        reset() { s.tmax = s.S().T; s.restart(); for (const k in mod) mod[k].visible = k === s.P.s; orb.arc(s.S().R, 0, K.TAU); },
        sync() {
          const q = s.S(), a = s.a(), h = s.G() / 2, aA = Q - h, aB = Q + h, L = q.v * .14, m = mod[s.P.s], hA = aA + Math.PI / 2, hB = aB + Math.PI / 2, on = s.t >= s.tA() - 1e-6, bn = s.t >= s.tB() - 1e-6, pA = K.polar(q.R, aA), pB = K.polar(q.R, aB);
          m.position.set(...K.polar(q.R, a)); m.rotation.y = a + Math.PI / 2; ea.spin(K.rad(200) + K.TAU * s.t / 1436); ar.put(K.polar(q.R, a), a + Math.PI / 2, L); ar.visible = !(on && a < aA + .02) && !(bn && a < aB + .02); done.arc(q.R, aA, Math.min(a, aB)); if (!on || a <= aA) done.visible = false;
          v1.put(pA, hA, L); v2.put(pB, hB, L); v1.visible = dots[0].visible = on; v2.visible = dots[1].visible = bn; dots[0].position.set(...pA); dots[1].position.set(...pB);
          const D = s.dv() * .14, mid = K.polar(q.R, Q); dv.put(mid, Q + Math.PI, D); dv.visible = bn; cl.put(mid, K.polar(RE * 1.02, Q)); cl.visible = bn;
          const TL = 1.75, O = [GX - .85, 0, .45], tip = K.polar(TL, hA); t1.put(O, hA, TL); t2.put(O, hB, TL); t3.put([O[0] + tip[0], 0, O[2] + tip[2]], Q + Math.PI, 2 * TL * Math.sin(h)); hub.position.set(...O); t1.visible = hub.visible = on; t2.visible = t3.visible = bn;
        },
        clock: () => 't = ' + F(s.t, s.P.s === 's' ? 1 : 0) + ' min',
        read() {
          const q = s.S(), dt = (s.tB() - s.tA()) * 60, on = s.t >= s.tA() - 1e-6, e = s.t >= s.tB() - 1e-6, A = s.dv() * 1000 / dt, hd = x => F(x, 0) + '°';
          return { r: { v: F(q.v, 2) + ' km/s', c: e ? '0 km/s' : '…', d: e ? F(s.dv(), 2) + ' km/s' : '…', a: e ? F(A, 2) + ' m/s²' : '…' }, verdict: !e ? ['info', on ? 'Velocity recorded at A' : 'Moving to A', on ? 'Wait until the satellite reaches B.' : `The satellite moves at a constant ${F(q.v, 2)} km/s.`] : ['info', `Velocity changed by ${F(s.dv(), 2)} km/s`, `This took ${F(dt / 60, 1)} min. The speed did not change, but the direction turned by ${s.P.g}°. So the satellite accelerated.`], table: { head: ['Point', { t: 'Speed', c: 'cyan' }, 'Direction turned'], rows: [['A', on ? F(q.v, 2) + ' km/s' : '…', on ? '0°' : '…'], ['B', e ? F(q.v, 2) + ' km/s' : '…', e ? hd(s.P.g) : '…']] } };
        }
      });
      const pt = (k, d = 0) => v => { const h = s.G() / 2; v.set(...K.polar(s.S().R + d, Q + (k ? h : -h))); };
      s.labels = [{ text: () => s.S().n, at: v => v.set(...K.polar(s.S().R, s.a(), .3)), lift: 22, pr: 2 }, { text: 'A', show: () => dots[0].visible, at: pt(0, .34), lift: -11, pr: 5 }, { text: 'B', show: () => dots[1].visible, at: pt(1, .34), lift: -11, pr: 5 }, { cls: 'amber', text: 'change in velocity', show: () => dv.visible, at: v => { v.set(0, 0, s.S().R + (s.P.g < 45 ? .75 : .1)); }, lift: -34, pr: 4 },
        { cls: 'cyan', text: 'velocity at A', show: () => t1.visible, at: v => { const p = K.polar(1.75 * .8, Q - s.G() / 2 + Math.PI / 2); v.set(GX - .85 + p[0], 0, .45 + p[2]); }, lift: -32, pr: 3 }, { cls: 'cyan', text: 'velocity at B', show: () => t2.visible, at: v => { const p = K.polar(1.75 * .8, Q + s.G() / 2 + Math.PI / 2); v.set(GX - .85 + p[0], 0, .45 + p[2]); }, lift: 12, pr: 3 }];
      return s;
    }
  });
})();

/* ===== tabs/6-challenge ===== */
/* Tab 6: release the puck at the right point (and with the right speed) so that it glides into the goal. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, HX = 1.3, HZ = .88, R = .5, GW = .13, START = 180, PR = .08, VS = .16;
  /* w: +1 anticlockwise, -1 clockwise. a: release angle that scores. T: period that gives the asked speed. */
  const MIS = {
    1: { n: 'Straight up the table', w: 1, a: 0, q: 'The puck moves anticlockwise. Where does its velocity point straight at the goal?' },
    2: { n: 'The other way round', w: -1, a: 270, q: 'Now the puck moves clockwise. Find the point where it is moving towards the goal.' },
    3: { n: 'At an angle', w: 1, a: 300, q: 'Draw the tangent from the goal to the circle. Where does it touch?' },
    4: { n: 'Right point, right speed', w: 1, a: 90, T: 1, q: 'The goal opens only for a puck at 3.14 m/s. Use v = 2πr ÷ T with r = 0.5 m.' },
    5: { n: 'Master shot', w: -1, a: 135, T: 1.5, q: 'The goal needs 2.09 m/s. Choose the period and the release point.' }
  };
  const vel = (w, a) => [-w * Math.sin(a), w * Math.cos(a)], shot = (w, deg) => { // where a puck released at this angle meets the rail
    const a = K.rad(deg), x = R * Math.cos(a), y = R * Math.sin(a), [u, v] = vel(w, a), X = HX - PR, Y = HZ - PR, tx = Math.abs(u) < 1e-9 ? 1e9 : ((u > 0 ? X : -X) - x) / u, ty = Math.abs(v) < 1e-9 ? 1e9 : ((v > 0 ? Y : -Y) - y) / v, D = Math.min(tx, ty); return { a, D, x: x + u * D, y: y + v * D, side: tx < ty ? (u > 0 ? 'E' : 'W') : v > 0 ? 'N' : 'S' };
  };
  for (const k in MIS) MIS[k].g = shot(MIS[k].w, MIS[k].a);
  const got = new Set(), FRESH = { a: 180, T: 2 };
  LAB.tabs.push({
    nav: 'Challenge', title: 'Release the puck', startLabel: 'Launch', pips: 5, hold: 3,
    explain: 'A cord keeps the puck on a circle. When the cord lets go, the puck keeps the velocity it has at that moment. It glides in a straight line along the tangent.',
    params: [
      { key: 'm', type: 'choice', label: 'Mission', def: 1, physical: true, options: [1, 2, 3, 4, 5].map(v => ({ v, label: String(v) })) },
      { key: 'a', type: 'range', label: 'Release point (angle on the table)', min: 0, max: 345, step: 15, dec: 0, unit: '°', def: 180, physical: true, fmt: v => v + '°' },
      { key: 'T', type: 'range', label: 'Period, T', min: 1, max: 4, step: .5, dec: 1, unit: 's', def: 2, physical: true, show: s => !!MIS[s.P.m].T },
      { key: 'go', type: 'pad', label: 'Continue', options: [{ v: 'next', label: 'Next mission' }] }
    ],
    reads: [{ k: 'v', label: 'Speed of the puck', c: 'cyan' }, { k: 'p', label: 'Path now' }, { k: 'w', label: 'Turning direction' }, { k: 'n', label: 'Speed needed', c: 'amber' }],
    steps: ['Find the goal. Note which way the puck turns.', 'Choose the release point where the velocity points at the goal.', 'In missions 4 and 5, also choose the period that gives the speed.', 'Press Launch. If you miss, look at the straight path and try again.'],
    remember: ['On the circle, the velocity is along the tangent.', 'When the cord lets go, the puck moves along that tangent. It does not fly straight outwards.', 'The puck leaves with the same speed that it had on the circle.'],
    auto: [
      { set: { m: 1, a: 0, T: 2 }, say: 'Released at 0°, the puck moves straight up the table.' }, { set: { m: 1, a: 45, T: 2 }, say: 'A miss: released too late, the puck has already turned to the left.' }, { set: { m: 2, a: 270, T: 2 }, say: 'Clockwise: at 270° the puck is moving left.' }, { set: { m: 3, a: 300, T: 2 }, say: 'Released at 300°, the tangent leads to the goal.' }, { set: { m: 4, a: 90, T: 1 }, say: 'Mission 4: 2π × 0.5 m ÷ 1 s = 3.14 m/s.' }, { set: { m: 5, a: 135, T: 1.5 }, say: 'Mission 5: 2π × 0.5 m ÷ 1.5 s = 2.09 m/s.' }
    ],
    note: 'Ideal air table: no friction. Shown at half speed.',
    build() {
      const { scene, root } = LAB.engine.stage(3.6); LAB.airTable(root, HX, HZ, R); const puck = LAB.puck(); puck.scale.setScalar(1.38); const cord = K.link(M.satin(0x20344c), .0045), slack = K.mesh(K.tube([[.03, .05, 0], [.07, .02, .02], [.1, .008, -.02], [.14, .008, .015], [.17, .008, -.01]], .0045, 30, 8), M.satin(0x20344c)), goal = LAB.goal(GW), arc = K.flat(K.PATH, .008, .012, 260), line = K.link(M.glow(0xffa000, .9), .008), ar = K.vec(K.VEL, .012), mk = K.mesh(new T.TorusGeometry(.1, .007, 10, 44).rotateX(Math.PI / 2), M.glow(0xffa000, .9), null, null, false); root.add(puck, cord, slack, goal, arc, line, ar, mk);
      const s = LAB.timed({
        scene, root, res: null, passed: () => got, rate: () => .5, tmax: 4, cam: { target: [0, -.06, 0], dir: [0, 1.15, 1], w: 3.1, h: 2.05, min: .22, max: 1.35, floor: -.3 },
        M: () => MIS[s.P.m], TT: () => s.M().T ? s.P.T : 2, v: () => K.TAU * R / s.TT(), sh: () => shot(s.M().w, s.P.a), turn: () => 360 + ((s.M().w * (s.P.a - START)) % 360 + 360) % 360, tr: () => s.turn() / 360 * s.TT(), ang: () => K.rad(START) + s.M().w * K.TAU * Math.min(s.t, s.tr()) / s.TT(), free: () => s.t > s.tr() + 1e-9,
        pos() { const a = s.ang(); let x = R * Math.cos(a), y = R * Math.sin(a); if (s.free()) { const [u, v] = vel(s.M().w, a), d = Math.min(s.sh().D, (s.t - s.tr()) * s.v()); x += u * d; y += v * d; } return [x, y]; },
        reset() { s.res = null; s.tmax = s.tr() + s.sh().D / s.v(); s.restart(); const g = s.M().g, sd = { N: [0, g.x, -HZ], S: [Math.PI, g.x, HZ], E: [-Math.PI / 2, HX, -g.y], W: [Math.PI / 2, -HX, -g.y] }[g.side]; goal.rotation.y = sd[0]; goal.position.set(sd[1], .002, sd[2]); mk.position.set(...K.polar(R, K.rad(s.P.a), .012)); },
        manual() { Object.assign(s.P, FRESH); s.reset(); }, // do not hand over the demonstrated answer
        action() { s.P.m = s.P.m % 5 + 1; Object.assign(s.P, FRESH); s.reset(); return 'stop'; },
        sync() {
          const [x, y] = s.pos(), a = s.ang(), w = s.M().w, f = s.free(), p = [x, .006, -y]; puck.position.set(...p); cord.visible = !f; if (!f) cord.put([.03 * Math.cos(a), .052, -.03 * Math.sin(a)], [x - .02 * Math.cos(a), .056, -y + .02 * Math.sin(a)]); slack.visible = f; slack.rotation.y = a; arc.arc(R, K.rad(START), a, K.TAU);
          line.visible = f; if (f) line.put(K.polar(R, a, .012), [x, .012, -y]); ar.put([x, .1, -y], a + w * Math.PI / 2, s.done ? 0 : s.v() * VS); 
        },
        clock: () => s.done ? 'stopped at the rail' : !s.t ? 'ready' : s.free() ? 'released' : 'on the cord',
        read() {
          const m = s.M(); let vd = ['info', `Mission ${s.P.m}: ${m.n}`, m.q]; if (s.res) vd = ['rest', `Goal! Mission ${s.P.m} complete`, `Released at ${s.P.a}°, the puck moved along the tangent into the goal${m.T ? ' at ' + F(s.v(), 2) + ' m/s' : ''}.`];
          else if (s.res === false) { const on = s.hit(); vd = ['info', 'Not yet', on ? `Right point, but the speed was ${F(s.v(), 2)} m/s. The goal needs ${F(K.TAU * R / m.T, 2)} m/s.` : 'The gold line is the tangent at your release point. Move the release point so that this line leads to the goal.']; }
          return { r: { v: F(s.done ? 0 : s.v(), 2) + ' m/s', p: s.done ? 'at rest' : s.free() ? 'straight line' : 'circle', w: m.w > 0 ? 'anticlockwise' : 'clockwise', n: m.T ? F(K.TAU * R / m.T, 2) + ' m/s' : 'any' }, verdict: vd };
        }
      }, () => { s.res = null; if (s.done) { s.res = s.hit() && (!s.M().T || s.P.T === s.M().T); if (s.res && LAB.app.mode === 'manual') got.add(s.P.m); } });
      s.hit = () => { const g = s.M().g, q = s.sh(); return q.side === g.side && Math.hypot(q.x - g.x, q.y - g.y) < GW - .02; };
      s.labels = [{ text: () => s.M().T ? 'Goal: ' + F(K.TAU * R / s.M().T, 2) + ' m/s' : 'Goal', at: v => v.set(goal.position.x, .2, goal.position.z), lift: 6, pr: 4 }, { cls: 'cyan', text: () => s.done ? '' : F(s.v(), 2) + ' m/s', at: v => { const [x, y] = s.pos(); v.set(x, .08, -y); }, lift: 16, pr: 5 }, { text: () => s.t && s.free() ? '' : 'Release at ' + s.P.a + '°', at: v => v.set(...K.polar(R, K.rad(s.P.a), .01)), lift: -36, pr: 3 }];
      return s;
    }
  });
})();

/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['round', 'direction', 'measure', 'compare', 'acceleration', 'challenge'];
  const A = LAB.app = { i: -1, tab: null, sim: null, mode: 'auto', playing: false, sc: 0, hold: 0, busy: false, cache: [] };
  let ui = {}, lastUi = 0, visible = true;

  /* ---------- panel ---------- */
  const CLS = { amber: 'ground', cyan: 'moving' };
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

