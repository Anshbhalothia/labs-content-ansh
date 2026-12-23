/* Human Hearing. Needs three.js r128 (three.min.js). Includes the three.js r128 OrbitControls add-on (MIT). */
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
    skin: () => patch(P({ color: 0xc07a5c, roughness: .52, clearcoat: .18, clearcoatRoughness: .5 }), 'skin', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb*=mix(vec3(1.02,.84,.80),vec3(1.,1.,1.),n3(vPw*13.))*(.90+.16*n3(vPw*170.));' }),
    /* cut face of the head: skin, fat, gristle round the outer canal, spongy bone; hollows are lined with pink skin */
    tissue: () => patch(P({ color: 0xffffff, roughness: .55, clearcoat: .25, clearcoatRoughness: .4 }), 'tissue', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: `{vec3 p=vPw;float x=p.x+.018*n3(p*14.)+.10*p.y*p.y;vec3 bone=mix(vec3(.74,.60,.42),vec3(.86,.75,.58),n3(p*30.));float po=n3(p*vec3(105.,105.,70.));bone=mix(bone,vec3(.42,.22,.13),smoothstep(.58,.80,po)*.55);vec3 dense=vec3(.88,.80,.66)*(.93+.12*n3(p*60.));float dc=abs(p.y)-.075;bone=mix(bone,dense,1.-smoothstep(.030,.062,min(abs(length((p.xy-vec2(.005,.045))/vec2(.118,.165))-1.)*.13,abs(length((p.xy-vec2(.265,-.055))/vec2(.180,.175))-1.)*.17)));vec3 c=bone;vec3 fat=mix(vec3(.90,.62,.24),vec3(.98,.80,.46),n3(p*vec3(38.,38.,30.)));vec3 gr=vec3(.72,.80,.80)*(.92+.14*n3(p*40.));vec3 mus=mix(vec3(.46,.09,.07),vec3(.66,.20,.15),n3(p*vec3(90.,9.,60.)));c=mix(mus,c,smoothstep(-.400,-.392,x));c=mix(fat,c,smoothstep(-.455,-.447,x));c=mix(vec3(.80,.42,.33),c,smoothstep(-.503,-.498,x));float g=step(x,-.27)*step(-.50,x)*(1.-smoothstep(.040,.046,abs(dc-.018)+.02));c=mix(c,gr,g);if(p.z<-.006&&p.z>-.20&&abs(p.y)<.43&&p.x<.63)c=(p.x<-.10?vec3(.80,.47,.36):vec3(.74,.27,.24))*(.86+.22*n3(p*36.));diffuseColor.rgb=c*c*.62+c*.06;}` }),
    drum: () => { const m = P({ color: 0xcf9f8c, roughness: .25, clearcoat: .9, clearcoatRoughness: .15, transparent: true, opacity: .82 }); m.side = D2; return m; }, gristle: () => P({ color: 0xd9b7a4, roughness: .4, clearcoat: .5 }), ossicle: () => patch(P({ color: 0xd8c39a, roughness: .38, clearcoat: .45, clearcoatRoughness: .25 }), 'oss', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb*=.86+.20*n3(vPw*70.);' }), labyrinth: () => patch(P({ color: 0x6b54b4, roughness: .32, clearcoat: .7, clearcoatRoughness: .2 }), 'lab', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb*=.82+.30*n3(vPw*34.);' }), nerve: () => P({ color: 0xd99a1c, roughness: .42, clearcoat: .4 }), aid: () => P({ color: 0x3c4a5a, roughness: .28, metalness: .3, clearcoat: 1, clearcoatRoughness: .08 }), tubing: () => glass(S({ color: 0x9fc4d8, roughness: .05, transparent: true, depthWrite: false }), .30, .85),
    cbone: () => patch(P({ color: 0xb99b6e, roughness: .5, clearcoat: .25, clearcoatRoughness: .4 }), 'cbone', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb*=.80+.18*n3(vPw*26.)+.16*n3(vPw*110.);' }), membr: () => { const m = P({ color: 0xa8544e, roughness: .4, clearcoat: .5, clearcoatRoughness: .2 }); m.side = D2; return m; }, epith: () => patch(P({ color: 0xb0606a, roughness: .42, clearcoat: .6, clearcoatRoughness: .25 }), 'epi', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: '{vec2 q=vPw.xz*26.;float c=smoothstep(.25,.6,n3(vec3(q,1.))*.6+n3(vec3(q*2.7,4.))*.4);diffuseColor.rgb*=mix(.78,1.08,c);if(vPw.y<.352)diffuseColor.rgb*=mix(vec3(.78,.66,.78),vec3(1.05,.92,.92),smoothstep(.30,.62,.5+.5*sin((vPw.x+vPw.z)*96.+3.*n3(vPw*vec3(20.,8.,20.)))))*(.7+.5*smoothstep(.10,.34,vPw.y));}' }), hcell: () => P({ color: 0x6d52b8, roughness: .38, clearcoat: .7, clearcoatRoughness: .2 }), cuticle: () => P({ color: 0xb890b0, roughness: .35, clearcoat: .6 }), hairs: () => P({ color: 0xe0c878, roughness: .38, clearcoat: .4 }), hairx: () => S({ color: 0x8a7f76, roughness: .7 }),
    glass: () => glass(S({ color: 0xa9cdd3, roughness: .03, transparent: true, depthWrite: false, side: D2 }), .035, .62), clear: () => glass(S({ color: 0x8fb9d6, roughness: .06, transparent: true, depthWrite: false }), .07, .72, 1.7), water: () => glass(S({ color: 0x58b4dc, roughness: .03, transparent: true, depthWrite: false }), .34, .72, 1.6)
  }, SHADED = n => !['glass', 'clear', 'glow', 'water', 'tubing'].includes(n), MC = {};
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
    /* one or two pure tones */
    pure: () => { const a = osc('sine', 440, out), b = osc('sine', 440, out); return { play(e, f, x) { a.o.frequency.value = f; if (x) b.o.frequency.value = x; set(a.g.gain, e * .45); set(b.g.gain, x ? e * .35 : 0); }, off() { set(a.g.gain, 0); set(b.g.gain, 0); } }; },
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
/* The ear and its parts, the hearing ranges and the sensory cells. Every rig has at{}, the places of its labels. */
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

  const HZ = LAB.hz = f => f >= 10000 ? floor(f / 1000) + ' ' + String(f % 1000).padStart(3, '0') + ' Hz' : f + ' Hz', EMI = (m, hex, k) => { m.emissive.setHex(hex); m.emissiveIntensity = k; };
  const post = (g, x, y, z = 0, k = 1) => { const p = K.part('tools', 'post'), f = K.part('tools', 'foot'); p.scale.set(k, y, k); p.position.set(x, 0, z); f.position.set(x, 0, z); g.add(p, f); return [p, f]; };
  /* small lights that run along a line; put(i, u 0..1, size) */
  const sparks = (s, par, n, path, r = .008, hex = 0xffc400) => { const c = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p))), m = new T.MeshBasicMaterial({ color: hex, toneMapped: false }), o = new T.InstancedMesh(new T.SphereGeometry(r, 14, 10), m, n), M = new T.Matrix4(), v = new T.Vector3(); s.own.push(m); o.frustumCulled = false; par.add(o); return { put(i, u, k = 1) { const on = u > 0 && u < 1 && k > 0; c.getPoint(clamp(u, 0, 1), v); M.makeScale(on ? k : 0, on ? k : 0, on ? k : 0); M.setPosition(v); o.setMatrixAt(i, M); o.instanceMatrix.needsUpdate = true; } }; };
  /* the moving parts of the middle ear; set(a): a = turn of hammer and anvil */
  const middle = (s, g) => { const mo = K.fresh('ossicle'), md = K.fresh('drum'), uD = { value: 0 }; md.side = T.DoubleSide; K.patch(md, 'push', { u: { uD }, vh: 'uniform float uD;', v: '{float r=length(position-vec3(-.108,.004,0.))/.082;transformed.x+=uD*max(0.,1.-r*r);}' }); s.own.push(mo, md); const ha = new T.Group(), pi = new T.Group(), st = K.part('ear6', 'stirrup', { ossicle: mo }), dr = K.part('ear6', 'drum', { drum: md }); ha.position.set(.012, .134, 0); pi.position.set(-.012, -.134, 0); pi.add(K.part('ear6', 'hammer', { ossicle: mo }), K.part('ear6', 'anvil', { ossicle: mo })); ha.add(pi); g.add(dr, K.part('ear6', 'rim'), ha, st, K.part('ear6', 'window')); return { mo, md, set(a) { ha.rotation.z = a; st.position.x = a * .112; uD.value = a * .130; } }; };

  /* ---------- 1 · the way of sound through the ear ---------- */
  LAB.WAY = ['outer', 'canal', 'drum', 'bones', 'cochlea', 'nerve'];
  R.ear = (s, X) => {
    const g = group(s, X, 0), B = new T.Group(), Y = .62, S = 1.10; B.scale.setScalar(S); B.position.y = Y; g.add(B); const ms = K.fresh('skin'), ml = K.fresh('labyrinth'), mn = K.fresh('nerve'); s.own.push(ms, ml, mn); B.add(K.part('ear6', 'pinna', { skin: ms }), K.part('ear6', 'head'), K.part('ear6', 'block'), K.part('ear6', 'inner', { labyrinth: ml }), K.part('ear6', 'nerve', { nerve: mn })); const mid = middle(s, B), aid = K.part('ear6', 'aid'); B.add(aid); post(g, .055, Y - .40 * S, -.17, 1.3); const wv = Array.from({ length: 6 }, () => pulse(s, B, 'x', 2, .012)), sp = sparks(s, B, 26, [[.300, -.03, .05], [.36, -.02, .02], [.45, .0, .012], [.55, .025, .012], [.66, .05, .012], [.76, .08, .0]], .0095), Q = (x, y, z) => [X + x * S, Y + y * S, z * S];
    const r = base({ g, slow: 1, f: () => 1, at: { outer: Q(-.66, .30, .04), canal: Q(-.32, .02, .06), drum: Q(-.112, -.05, .06), bones: Q(.02, .165, .02), cochlea: Q(.27, -.06, .10), nerve: Q(.60, .05, .05), aid: Q(-.64, .20, -.22), wave: Q(-.95, .0, .0) }, own: {
      gain: () => [1, .18, .85][r.P.a || 0], env: t => t < T0 ? 0 : K.smooth((t - T0) / .25) * (1 - K.smooth((t - T0 - 5.2) / .3)), force: () => 1, end: () => T0 + 7.4, V: .62, tb: T0 + 1.25, seen: t => { const u = t - T0; return u < .35 ? 0 : u < 1.2 ? 1 : u < 1.4 ? 2 : u < 1.9 ? 3 : u < 2.5 ? 4 : 5; },
      draw(t) { const u = t - T0, amp = r.P.a === 2 ? 1.25 : 1; for (let k = 0; k < 6; k++) { const n = floor(max(0, u / .42) - k), q = u - n * .42, x = -1.02 + q * r.V, inC = K.smooth((x + .72) / .14), on = n >= 0 && n * .42 < 5.2 && x < -.13; wv[k].set(x, inC * .012 * sin((x + .56) * 7), 0, K.lerp(.20, .062, inC), on ? .95 * min(1, q / .15) : 0, false); }
        const e = K.smooth((u - 1.4) / .3) * (1 - K.smooth((u - 6.5) / .3)), w = TAU * u / .42; mid.set(.085 * e * amp * sin(w)); aid.visible = r.P.a === 2; const c = K.smooth((u - 1.9) / .4) * (1 - K.smooth((u - 6.7) / .3)) * r.gain(), h = LAB.WAY[r.P.k]; for (let i = 0; i < 26; i++) { const v = (u - 2.4) * .8 - i / 26, z = ((v % 1) + 1) % 1; sp.put(i, u > 2.4 && v > -1 && u < 7 && z < .8 * (u - 2.4) ? z : 0, (i * 7 % 26) / 26 < r.gain() ? 1 : 0); }
        const b = .5 + .5 * sin(t * 4), H = (m, n, hex, base0 = 0, hb = 0) => EMI(m, h === n ? hex : hb || hex, h === n ? .10 + .16 * b + base0 : base0); H(ms, 'outer', 0xff7a30); H(mid.md, 'drum', 0xff6a20); H(mid.mo, 'bones', 0xff8a20); H(ml, 'cochlea', 0x6a4cff, c * (.25 + .15 * sin(w)), 0x5a7cff); H(mn, 'nerve', 0xffa000, 0); },
      tone: (e, t) => ['voice', r.env(t) * [.8, .10, .7][r.P.a || 0], 150] } }); return r;
  };

  /* ---------- 2 · eardrum and the three small bones, enlarged ---------- */
  R.bones = (s, X) => {
    const S = 2.75, Y = .62, g = group(s, X, 0), B = new T.Group(); B.scale.setScalar(S); B.position.set(-.12, Y, 0); g.add(B); const mid = middle(s, B), ml = K.fresh('labyrinth'); s.own.push(ml); B.add(K.part('ear6', 'inner', { labyrinth: ml })); post(g, -.12 - .080 * S, Y - .078 * S, 0, .9); post(g, -.12 + .268 * S, Y - .205 * S, -.02, .9); { const st = K.mesh(new T.CylinderGeometry(.006, .006, .42, 14), K.material('steel')); st.position.set(-.12 + .012 * S, Y + .134 * S, -.22); st.rotation.x = PI / 2; g.add(st); post(g, -.12 + .012 * S, Y + .134 * S, -.43, .9); }
    const wv = Array.from({ length: 5 }, () => pulse(s, B, 'x', 2, .008)), mw = new T.MeshBasicMaterial({ color: 0x2f7fff, transparent: true, depthWrite: false, toneMapped: false }), lw = Array.from({ length: 4 }, () => { const o = K.mesh(new T.TorusGeometry(1, .06, 10, 48), mw.clone(), null, false); s.own.push(o.material); o.rotation.y = PI / 2; o.renderOrder = 9; o.material.depthTest = false; B.add(o); return o; }); s.own.push(mw);
    const Q = (x, y, z) => [X - .12 + x * S, Y + y * S, z * S], r = base({ g, slow: 400, f: () => +r.P.f, at: { drum: Q(-.135, .075, .03), hammer: Q(-.018, .150, .0), anvil: Q(.056, .140, 0), stirrup: Q(.090, -.004, .02), cochlea: Q(.29, -.13, .06), wave: Q(-.26, .0, 0) }, own: {
      force: () => r.P.q === 'loud' ? 1 : .35, stiff: () => r.P.b === 'stiff' ? .12 : 1, end: () => T0 + 8, env: t => t < T0 ? 0 : K.smooth((t - T0) / .5) * (1 - K.smooth((t - T0 - 7.4) / .5)), sig: t => r.env(t) * sin(TAU * r.f() / 400 * (t - T0)), wave: t => r.amp(t) * r.stiff() * sin(TAU * r.f() / 400 * (t - T0)), press: t => 22 * r.stiff(), 
      draw(t) { const u = t - T0, P = 400 / r.f(), e = r.env(t); mid.set(.115 * r.wave(t)); for (let k = 0; k < 5; k++) { const n = floor(max(0, u / P) - k), q = u - n * P, x = -.125 - .11 + q * .11 / P * 1; wv[k].set(min(x, -.125), .0, 0, .076, n >= 0 && x < -.13 && u < 7.4 ? min(1, q / .2) * (.30 + .65 * r.force()) : 0, false); } for (let k = 0; k < 4; k++) { const z = ((u / P - k) % 4 + 4) % 4, x = .126 + z * .022, o = lw[k]; o.position.set(x, .028 + z * .002, -.012); o.scale.setScalar(.012 + .009 * z); o.material.opacity = u > k * P ? e * r.force() * r.stiff() * .9 * (1 - z / 4) : 0; } },
      tone: (e, t) => ['pure', e * r.stiff() * .9, r.f()] } }); return r;
  };

  /* ---------- 3 · cochlea, opened from above ---------- */
  LAB.place = f => 1 - Math.log10(f / 165.4 + .88) / 2.1; /* 0 = entrance, 1 = tip */
  const SPI = { a: f => -.35 + f * TAU * 2.6, r: f => .60 - .49 * f ** .93, y: f => .10 + .09 * f, w: f => .034 + .030 * f }, at3 = (f, d = 0, h = 0) => { f = clamp(f, 0, 1); const a = SPI.a(f), q = SPI.r(f) + d; return [cos(a) * q, SPI.y(f) + h, -sin(a) * q]; };
  R.coch = (s, X) => {
    const g = group(s, X, 0), Y = .30, B = new T.Group(); B.position.y = Y; g.add(B); for (const p of ['shell', 'shelf', 'core', 'stand']) B.add(K.part('cochlea6', p)); g.add(K.mesh(new T.CylinderGeometry(.10, .16, .25, 48), K.material('white'), [0, .125, 0])); contact(s, g, 'cochlea6');
    const n = 520, q = 7, P = new Float32Array((n + 1) * q * 3), C = new Float32Array(P.length), I = [], ge = new T.BufferGeometry(); for (let i = 0; i < n; i++) for (let j = 0; j < q - 1; j++) { const a = i * q + j; I.push(a, a + q, a + 1, a + 1, a + q, a + q + 1); } ge.setAttribute('position', new T.BufferAttribute(P, 3)); ge.setAttribute('color', new T.BufferAttribute(C, 3)); ge.setIndex(I); const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .35, side: T.DoubleSide }); s.own.push(m); const o = new T.Mesh(ge, m); o.frustumCulled = false; o.receiveShadow = true; B.add(o);
    const NC = 230, hm = new T.MeshStandardMaterial({ roughness: .4 }), hc = new T.InstancedMesh(new T.ConeGeometry(.0042, .022, 7), hm, NC * 2), M = new T.Matrix4(), c0 = new T.Color(0xd8b860), c1 = new T.Color(0xff3c00), rb = new T.Color(0x5a3f9c), col = new T.Color(); s.own.push(hm); hc.frustumCulled = false; for (let i = 0; i < NC * 2; i++) hc.setColorAt(i, c0); B.add(hc); const sg = [0, 1].map(() => { const mm = new T.MeshBasicMaterial({ color: 0xffc400, toneMapped: false }), k = new T.InstancedMesh(new T.SphereGeometry(.0085, 12, 9), mm, 14); s.own.push(mm); k.frustumCulled = false; B.add(k); return k; });
    const env = (f, p) => f < p ? exp((f - p) / .11) : exp(-(((f - p) / .022) ** 2)), ph = (f, p) => TAU * (4 * f + 2.2 * exp(-Math.abs(p - f) / .10)), r = base({ g, slow: 1, f: () => 1, at: { p: [0, 0, 0], p2: [0, 0, 0], base: [0, 0, 0], tip: [0, 0, 0] }, own: {
      force: () => 1, end: () => T0 + 7, env: t => t < T0 ? 0 : K.smooth((t - T0 - .1) / .7) * (1 - K.smooth((t - T0 - 6.3) / .5)), F: () => r.P.n === 2 ? [r.P.f, 3000] : [r.P.f], disp: (f, t) => { let y = 0; const e = r.env(t); for (const F0 of r.F()) { const p = LAB.place(F0); y += e * env(f, p) * sin(TAU * 1.1 * (t - T0) - ph(f, p)); } return y; }, size: f => { let y = 0; for (const F0 of r.F()) y = max(y, env(f, LAB.place(F0))); return y; },
      draw(t) { const e = r.env(t); for (let i = 0; i <= n; i++) { const f = i / n, d = .030 * r.disp(f, t), z = r.size(f) ** 3 * e, w = SPI.w(f); col.copy(rb).lerp(c1, min(1, z * 1.7)); for (let j = 0; j < q; j++) { const u = j / (q - 1) * 2 - 1, k = (i * q + j) * 3, v = at3(f, u * w, d * (1 - u * u)); P[k] = v[0]; P[k + 1] = v[1]; P[k + 2] = v[2]; C[k] = col.r; C[k + 1] = col.g; C[k + 2] = col.b; } } ge.attributes.position.needsUpdate = ge.attributes.color.needsUpdate = true; ge.computeVertexNormals();
        for (let i = 0; i < NC; i++) { const f = (i + .5) / NC, d = .030 * r.disp(f, t), z = r.size(f) ** 3 * e; for (let j = 0; j < 2; j++) { const v = at3(f, SPI.w(f) * (j ? .42 : -.30), d * .85 + .010); M.identity(); M.setPosition(...v); hc.setMatrixAt(i * 2 + j, M); hc.setColorAt(i * 2 + j, col.copy(c0).lerp(c1, z)); } } hc.instanceMatrix.needsUpdate = hc.instanceColor.needsUpdate = true;
        sg.forEach((k, j) => { const F0 = r.F()[j]; k.visible = !!F0 && e > .5; if (!k.visible) return; const p = clamp(LAB.place(F0), .005, .995), a = at3(p, -SPI.w(p)), rr = Math.hypot(a[0], a[2]), kx = min(1, .10 / rr); for (let i = 0; i < 14; i++) { const u = ((t * .55 + i / 14) % 1), v1 = min(1, u * 2), v2 = max(0, u * 2 - 1); M.identity(); M.setPosition(a[0] * K.lerp(1, kx, v1), a[1] + .02 + K.lerp(0, .24 - a[1], K.smooth(v1)) + .16 * v2, a[2] * K.lerp(1, kx, v1) * (1 - v2 * .5)); k.setMatrixAt(i, M); } k.instanceMatrix.needsUpdate = true; });
        const L = (f, h) => { const v = at3(f, 0, h); return [X + v[0], Y + v[1], v[2]]; }; r.at.p = L(LAB.place(r.P.f), .05); r.at.p2 = L(LAB.place(3000), .05); r.at.base = L(.0, .02); r.at.tip = L(1, .04); r.at.nerve = [X, Y + .50, 0]; },
      tone: (e, t) => ['pure', e * .8, r.P.f, r.P.n === 2 ? 3000 : 0] } }); return r;
  };

  /* ---------- 4 · hearing ranges on a scale from 10 Hz to 200 000 Hz ---------- */
  LAB.EARS = [['Child', 20, 20000, 0x1f7ae6], ['Older person', 20, 12000, 0x12a0b8], ['Elephant', 16, 12000, 0x7a8794], ['Dog', 67, 45000, 0xe07b00], ['Bat', 2000, 110000, 0x8a4bd0], ['Dolphin', 75, 150000, 0x18a066]];
  R.range = (s, X) => {
    const g = group(s, X, .08), W = 1.62, A = Math.atan2(.25, .60), L = .65, fx = f => -.46 + 1.24 * Math.log10(f / 10) / Math.log10(20000); g.add(K.part('range6', 'desk')); contact(s, g, 'range6'); const D = new T.Group(); D.position.set(0, .195, 0); D.rotation.x = A; g.add(D); /* local x along the scale, z down the slope, y away from it */
    const pw = 2400, ph = round(pw * .63 / 1.58), pm = K.screen(pw, ph), pl = new T.Mesh(new T.PlaneGeometry(1.58, .63).rotateX(-PI / 2), pm); s.own.push(pm); pl.position.y = .0025; D.add(pl); const PX = x => (x + .79) / 1.58 * pw, RZ = i => -.235 + i * .078, PY = z => (z + .315) / .63 * ph;
    pm.set(0, c => { c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, pw, ph); const x0 = PX(fx(10)), x1 = PX(fx(20)), x2 = PX(fx(20000)), x3 = PX(fx(200000)), yb = PY(.200); c.fillStyle = '#efe6fb'; c.fillRect(x0, 0, x1 - x0, yb); c.fillStyle = '#e3f3ff'; c.fillRect(x1, 0, x2 - x1, yb); c.fillStyle = '#ffeedd'; c.fillRect(x2, 0, x3 - x2, yb); for (let d = 1; d <= 5; d++) for (let k = 1; k < 10; k++) { const f = k * 10 ** d; if (f > 200000) break; c.fillStyle = k === 1 ? 'rgba(24,44,70,.55)' : 'rgba(24,44,70,.13)'; c.fillRect(PX(fx(f)) - 2, 0, k === 1 ? 5 : 3, yb); } LAB.EARS.forEach((e, i) => { LAB.txt(c, e[0], PX(-.49), PY(RZ(i)), 50, '#182c46', 750, 'right'); }); [[10, '10'], [100, '100'], [1000, '1000'], [10000, '10 000'], [100000, '100 000']].forEach(([f, n]) => LAB.txt(c, n, PX(fx(f)), PY(.225), 44, '#182c46', 750)); LAB.txt(c, 'Hz', PX(-.55), PY(.225), 44, '#182c46', 750); LAB.txt(c, 'sound we can hear', (x1 + x2) / 2, PY(.275), 46, '#165fb3', 750); LAB.txt(c, 'ultrasound', (x2 + x3) / 2, PY(.275), 46, '#a05a00', 750); LAB.txt(c, 'infrasound', PX(-.49) - 10, PY(.275), 46, '#6b3fa8', 750); });
    const bars = LAB.EARS.map(([, a, b, hex], i) => { const x0 = fx(a), x1 = fx(b), m = new T.MeshStandardMaterial({ color: hex, roughness: .25, emissive: hex }), gl = K.mesh(new T.CylinderGeometry(.0225, .0225, 1.262, 36, 1, true).rotateZ(PI / 2), K.material('glass'), [fx(10) + .62, .026, RZ(i)], false), o = K.mesh(new T.CylinderGeometry(.0150, .0150, x1 - x0, 30).rotateZ(PI / 2), m, [(x0 + x1) / 2, .026, RZ(i)]); s.own.push(m); for (const x of [x0, x1]) { const e = K.mesh(new T.SphereGeometry(.0150, 24, 16), m, [x, .026, RZ(i)]); D.add(e); } for (const x of [fx(10), fx(10) + 1.24]) D.add(K.mesh(new T.CylinderGeometry(.026, .026, .016, 36).rotateZ(PI / 2), K.material('steel'), [x, .026, RZ(i)])); D.add(o, gl); return m; });
    const gm = new T.MeshBasicMaterial({ color: 0xff3d00, toneMapped: false }), gs = new T.MeshBasicMaterial({ color: 0xff6a00, transparent: true, opacity: .20, depthWrite: false, side: T.DoubleSide, toneMapped: false }), G = new T.Group(); s.own.push(gm, gs); G.add(K.mesh(new T.BoxGeometry(.005, .005, .49), gm, [0, .058, -.045], false), K.mesh(new T.BoxGeometry(.005, .058, .005), gm, [0, .029, .200], false), K.mesh(new T.BoxGeometry(.005, .058, .005), gm, [0, .029, -.290], false)); const sheet = new T.Mesh(new T.PlaneGeometry(.49, .056).rotateY(PI / 2), gs); sheet.position.set(0, .029, -.045); sheet.renderOrder = 6; G.add(sheet); D.add(G); const grey = new T.Color(0x9fb0bf);
    const sg = new T.Group(); sg.position.z = -.42; g.add(sg); const sp = speaker(s, sg, -.42, .62, .42), wv = Array.from({ length: 5 }, () => pulse(s, sg, 'x', 2, .012));
    const r = base({ g, slow: 1, f: () => r.P.v0 || LAB.F4[r.P.i], at: { gate: [0, 0, 0], spk: [X - .46, .82, -.34] }, own: {
      force: () => 1, end: () => T0 + 3.2, env: t => t < T0 ? 0 : K.smooth((t - T0) / .12) * (1 - K.smooth((t - T0 - 2.9) / .25)), hears: i => r.f() >= LAB.EARS[i][1] && r.f() <= LAB.EARS[i][2],
      draw(t) { const f = r.f(), e = r.env(t), x = fx(f); G.position.x = x; bars.forEach((m, i) => { const on = r.hears(i) ? e : 0; m.color.setHex(LAB.EARS[i][3]).multiplyScalar(.55).lerp(grey, .62 * (1 - on)); m.emissiveIntensity = on * (.42 + .16 * sin(t * 9)); }); sp.move(.045 * e * sin(t * 50)); const u = t - T0; for (let k = 0; k < 5; k++) { const n = floor(max(0, u / .32) - k), q = u - n * .32, xx = -.40 + q * .62; wv[k].set(xx, .62, 0, .10 + .16 * (xx + .40), n >= 0 && n * .32 < 2.9 && xx < .62 ? .85 * (1 - (xx + .4) / 1.05) : 0, false); } r.at.gate = [X + x, .195 - .0 + .28 * sin(A) + .075, .08 - .29 * cos(A)]; },
      tone: (e, t) => { const f = r.f(); return ['pure', f >= 20 && f <= 20000 ? e * (f < 120 ? 1 : f < 700 ? .8 : .5) : 0, clamp(f, 20, 20000)]; } } }); return r;
  };

  /* ---------- 5 · hair cells: loudness, time and lasting damage ---------- */
  LAB.F4 = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 15000, 20000, 25000, 40000, 60000, 100000, 150000];
  LAB.NOISES = { whisper: ['Whisper', 30], talk: ['Talking', 60], traffic: ['Heavy traffic', 85], music: ['Loud earphones', 100], siren: ['Siren', 110] }; LAB.safe = L => 8 * 2 ** ((85 - L) / 3); /* hours per day */
  R.hair = (s, X) => {
    const g = group(s, X, .06), S = 1.06; const B = new T.Group(); B.scale.setScalar(S); g.add(B); B.add(K.part('hair6', 'slab')); contact(s, g, 'hair6'); const NX = 14, Zr = [-.175, .090, .186, .284], N = NX * 4, inst = p => { const q = K.part('hair6', p), a = q.children.map(c => { const o = new T.InstancedMesh(c.geometry, c.material, N); o.frustumCulled = false; o.castShadow = p !== 'cell'; o.receiveShadow = true; B.add(o); return o; }); return (i, M) => a.forEach(o => { o.setMatrixAt(i, M); o.instanceMatrix.needsUpdate = true; }); }, cell = inst('cell'), plt = inst('plate'), bun = inst('bundle'), bro = inst('broken'), M = new T.Matrix4(), Z = new T.Matrix4().makeScale(0, 0, 0), rnd = K.rng(5), ORD = Array.from({ length: N }, (_, i) => [rnd() + (i >= NX ? 0 : .35), i]).sort((a, b) => a[0] - b[0]).map(a => a[1]), rank = []; ORD.forEach((i, k) => { rank[i] = k; });
    const pos = i => [-.585 + (i % NX) * .090, .372, Zr[floor(i / NX)]]; for (let i = 0; i < N; i++) { const [x, y, z] = pos(i); M.makeTranslation(x, y, z); plt(i, M); M.makeTranslation(x, y - .008, z); cell(i, M); }
    const mu = new T.Group(), mp = K.part('muffs6', 'muffs'); mp.scale.setScalar(1.15); mp.position.set(.02, .60, -.50); mp.rotation.y = -.25; mu.add(mp); const ps = post(mu, .02, .86, -.50, .8); ps[0].scale.y = .925; g.add(mu); const wv = Array.from({ length: 5 }, () => pulse(s, g, 'x', 2, .012));
    const r = base({ g, slow: 1, f: () => 1, at: { b: [X - .10, .56, .16], cell: [X + .30, .26, .37], mu: [X + .02, .98, -.44], bad: [0, 0, 0] }, own: {
      L0: () => r.P.L || LAB.NOISES[r.P.s][1], L: () => r.L0() - (r.P.m ? 25 : 0), h: () => r.P.hh || LAB.H5[r.P.h], dose: () => r.h() / LAB.safe(r.L()), bad: () => { const d = r.dose(); return d <= 1.01 ? 0 : round(N * min(.86, .10 + .115 * Math.log2(d))); }, N, force: () => 1, end: () => T0 + 7, env: t => t < T0 ? 0 : K.smooth((t - T0) / .3) * (1 - K.smooth((t - T0 - 6.3) / .4)), lost: t => round(r.bad() * K.smooth((t - T0 - 1.2) / 4.6)),
      draw(t) { mu.visible = !!r.P.m; const e = r.env(t), u = t - T0, k = clamp((r.L() - 20) / 90, .02, 1), n = r.lost(t); let q = null; for (let i = 0; i < N; i++) { const [x, y, z] = pos(i); if (rank[i] < n) { M.makeRotationY((i * 37 % 7 - 3) * .16); M.setPosition(x, y, z); bro(i, M); bun(i, Z); if (i >= NX * 2 && !q) q = [x, y, z]; } else { M.makeRotationX(.44 * k * e * sin(u * 9 - x * 5)); M.setPosition(x, y, z); bun(i, M); bro(i, Z); } } r.at.bad = q ? [X + q[0] * S, .47, .06 + q[2] * S] : [0, -9, 0]; for (let j = 0; j < 5; j++) { const c = floor(max(0, u / .5) - j), v = u - c * .5, x = -.86 + v * .75; wv[j].set(x, .58, .02, .10, c >= 0 && c * .5 < 6 && x < .78 ? (.15 + .75 * k) * min(1, v / .2) * (1 - K.smooth((x - .5) / .28)) : 0, false); } r.n = n; },
      tone: (e, t) => { const a = e * (r.P.m ? .22 : 1), q = r.P.s; return q === 'whisper' ? ['breath', a * 1.2, 1] : q === 'talk' ? ['voice', a * .4 * (.6 + .4 * sin(t * 13)), 140] : q === 'traffic' ? ['reed', a * .4, 62 + 5 * sin(t * 1.3)] : q === 'music' ? ['speaker', a * .6 * (.4 + .6 * exp(-((t * 3) % 1) * 2.5)), [220, 277, 330, 440, 330, 277][floor(t * 3) % 6]] : ['speaker', a * .55, 640 + 220 * sin(t * 4)]; } } }); return r;
  };
  LAB.H5 = [.25, .5, 1, 2, 4, 8];
})();
/* ===== tabs ===== */
(function () {
  const LAB = window.LAB, F = LAB.fmt, HZ = LAB.hz, vec = f => v => v.set(...f()), T0 = LAB.T0, C = LAB.C, { min, max, floor, round } = Math, OK = '#7fe0a0', W = 1.06;
  const manual = () => LAB.app.mode === 'manual', opt = (v, label) => ({ v, label }), wipe = o => { for (const k in o) delete o[k]; }, last = (got, n, none) => { const q = Object.values(got).slice(-n); return q.length ? q : [none]; }, keep = (got, k, row) => { if (!got[k]) got[k] = row; };
  /* a changed setting acts at once while the scene runs; otherwise the scene starts */
  const live = (s, back) => () => LAB.app.playing && !s.done ? (s.t > back && (s.t = back), '') : 'play';

  /* ---------- 1 ---------- */
  const WAY = [
    ['Outer ear', 'collects sound', 'The outer ear (pinna) works like a funnel. It collects sound and guides it into the ear canal.'], ['Ear canal', 'guides sound', 'The canal is about 2.5 cm long. Sound travels through its air to the eardrum.'], ['Eardrum', 'starts to vibrate', 'The eardrum is a thin skin. The changing air pressure pushes and pulls it, so it vibrates.'],
    ['Three tiny bones', 'pass it on, stronger', 'Hammer, anvil and stirrup pass the vibration on and make its pressure many times bigger.'], ['Cochlea', 'makes nerve signals', 'The cochlea is filled with liquid. Its hair cells turn the vibration into electrical signals.'], ['Hearing nerve', 'carries signals to the brain', 'The nerve carries the electrical signals to the brain. Only there do we notice the sound.']];
  LAB.tabs.push({
    nav: 'Into the ear', title: 'From the air to the brain', startLabel: 'Send a voice', again: 'Send again', hold: 1.4,
    explain: 'This ear is cut open so that you can see inside. Follow a voice from the outer ear to the hearing nerve. Choose a part to light it up and read what it does.',
    params: [{ key: 'k', type: 'choice', label: 'Light up', def: 0, options: WAY.map((q, i) => opt(i, q[0])) }, { key: 'a', type: 'choice', label: 'This person', def: 0, options: [opt(0, 'Hears well'), opt(1, 'Hears weakly'), opt(2, 'Weak + hearing aid')] }],
    reads: [{ k: 'p', label: 'Part', c: 'cyan' }, { k: 'j', label: 'Its job' }, { k: 'w', label: 'The sound is now', c: 'amber' }, { k: 's', label: 'Signals to the brain', c: 'teal' }],
    steps: ['Send a voice and follow the orange rings.', 'Light up the six parts one after the other. Say what each one does.', 'Where does the vibration of air become a vibration of solid parts?', 'Where does it become an electrical signal?', 'Choose “Hears weakly”, then add the hearing aid. Listen and compare the yellow signals.'],
    remember: ['Outer ear → ear canal → eardrum → hammer, anvil, stirrup → cochlea → hearing nerve → brain.', 'The eardrum turns sound into vibration. The cochlea turns vibration into electrical signals.', 'A hearing aid has a microphone, an amplifier and a small loudspeaker. It makes sound stronger for the ear.'],
    auto: [{ set: { k: 0, a: 0 }, say: 'The outer ear collects the sound.' }, { set: { k: 2, a: 0 }, say: 'The eardrum starts to vibrate.' }, { set: { k: 4, a: 0 }, say: 'The cochlea makes electrical signals.' }, { set: { k: 5, a: 2 }, say: 'A hearing aid makes the sound stronger.' }],
    note: 'Model of a right ear, greatly enlarged. Middle and inner ear are drawn larger than the outer ear; colours are chosen for clarity. Everything is slowed down and the movements are far bigger than real. Signals are drawn as yellow dots. A hearing aid helps many people, but not every kind of hearing loss.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.ear(s, -.40), mon = s.display(W, -.84, -.34), NOW = ['still in the air', 'in the ear canal', 'at the eardrum', 'in the tiny bones', 'in the cochlea', 'on its way to the brain'], seen = () => s.t <= T0 ? 0 : r.seen(s.t), sig = () => ['strong', 'very weak', 'strong again'][s.P.a];
      Object.assign(s, { cam: { target: [-.04, .60, 0], dir: [-.30, .22, 1], w: 3.05, h: 1.62, wNarrow: 3.1, tNarrow: [.02, .62, 0] }, manual() { s.reset(); }, targets: () => [r.g], onParam: live(s, T0 + 3.2),
        sync() { r.draw(s.t); const n = s.t <= T0 ? -1 : r.seen(s.t); mon.set([n, s.P.k, s.P.a].join('|'), (g, w) => { LAB.txt(g, 'The way of sound', 56, 50, 36, C.T, 720, 'left'); WAY.forEach((q, i) => { const y = 112 + i * 62, on = i <= n; g.fillStyle = i === s.P.k ? '#16405c' : '#0d2434'; g.fillRect(48, y - 27, w - 96, 54); g.fillStyle = on ? C.E : '#2a4a5c'; g.beginPath(); g.arc(80, y, 13, 0, 7); g.fill(); LAB.txt(g, (i + 1) + '  ' + q[0], 112, y, 32, on ? C.T : C.M, 720, 'left'); LAB.txt(g, q[1], w - 70, y, 25, on ? C.P : C.M, 620, 'right'); }); LAB.txt(g, n < 5 ? 'sound on its way …' : 'signals: ' + sig(), w / 2, 510, 40, C.E, 780); }); },
        read: () => ({ r: { p: WAY[s.P.k][0], j: WAY[s.P.k][1], w: s.t <= T0 ? 'not made yet' : NOW[seen()], s: seen() === 5 ? sig() : '–' }, verdict: [seen() === 5 ? 'equation rest' : 'equation', WAY[s.P.k][0] + ': ' + WAY[s.P.k][1], WAY[s.P.k][2] + (s.P.a === 1 ? ' This person’s ear sends only weak signals, so speech is hard to follow.' : s.P.a === 2 ? ' The aid behind the ear picks up the voice, amplifies it and sends it into the canal.' : '')] }),
        labels: [...LAB.WAY.map((k, i) => ({ cls: ['amber', 'net', 'gold', 'gold', 'cyan', 'teal'][i], pr: i === 3 ? 7 : 6, text: () => WAY[i][0], at: vec(() => r.at[k]), lift: [22, -6, -18, 30, -16, 14][i] })), { cls: 'net', pr: 8, text: () => s.P.a === 2 ? 'Hearing aid' : '', at: vec(() => r.at.aid), lift: 44 }] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 2 ---------- */
  LAB.tabs.push({
    nav: 'Tiny bones', title: 'Three tiny bones make the push stronger', startLabel: 'Play the tone', again: 'Play again', hold: 1.4, table: true, tableTitle: 'Eardrum and stirrup',
    explain: 'The eardrum moves the hammer. Hammer and anvil turn together like a lever and push the stirrup into the cochlea. The push of the large eardrum is collected on the small foot of the stirrup.',
    params: [{ key: 'f', type: 'choice', label: 'Frequency', def: 200, options: [opt(200, '200 Hz'), opt(400, '400 Hz')] }, { key: 'q', type: 'choice', label: 'Loudness', def: 'loud', options: [opt('soft', 'Soft'), opt('loud', 'Loud')] }, { key: 'b', type: 'choice', label: 'Bones', def: 'free', options: [opt('free', 'Move freely'), opt('stiff', 'Stirrup is stiff')] }],
    reads: [{ k: 'e', label: 'Vibrations of the eardrum', c: 'cyan' }, { k: 'i', label: 'Vibrations of the stirrup', c: 'cyan' }, { k: 'p', label: 'Pressure on the liquid', c: 'teal' }, { k: 'h', label: 'What the person hears' }],
    steps: ['Play the tone. Find hammer, anvil and stirrup.', 'Watch: when the eardrum moves in, where does the stirrup move?', 'Choose 400 Hz. Do all parts still vibrate equally often?', 'Compare soft and loud. What changes, the number of vibrations or their size?', 'Make the stirrup stiff. What happens to the hearing?'],
    remember: ['Hammer, anvil and stirrup are the smallest bones of the body. The stirrup is only about 3 mm high.', 'They pass on the vibration with the same frequency.', 'Large eardrum, small stirrup foot and lever: together the pressure becomes about 22 times bigger.'],
    auto: [{ set: { f: 200, q: 'loud', b: 'free' }, say: 'Eardrum, hammer, anvil and stirrup vibrate together.' }, { set: { f: 400, q: 'soft', b: 'free' }, say: 'Higher and softer: more vibrations, smaller movement.' }, { set: { f: 200, q: 'loud', b: 'stiff' }, say: 'A stiff stirrup passes on almost nothing.' }],
    note: 'Shown 400 × slower than real. The movement is drawn thousands of times too large; really it is far too small to see. Typical values: eardrum 55 mm², stirrup foot 3.2 mm², lever 1.3 ×. The little rods only hold the model. A stiff stirrup is simplified; doctors can often help.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.bones(s, -.42), mon = s.display(W, -.84, -.34), stiff = () => s.P.b === 'stiff', on = () => s.t > T0 && !s.done;
      Object.assign(s, { cam: { target: [-.02, .62, 0], dir: [-.10, .16, 1], w: 3.0, h: 1.62, wNarrow: 3.1, tNarrow: [.04, .64, 0] }, manual() { s.reset(); }, targets: () => [r.g], onParam: live(s, T0 + 2),
        sync() { r.draw(s.t); LAB.board(mon, [s.P.f, s.P.b].join('|'), { title: 'From eardrum to stirrup', rows: [['Area 55 ÷ 3.2', '17 ×', C.K], ['Lever of the bones', '1.3 ×', C.E], ['Pressure in the end', stiff() ? '2–3 ×' : '22 ×', stiff() ? C.H : OK]], foot: stiff() ? 'stirrup hardly moves' : '17 × 1.3 ≈ 22', px: 42 }); },
        read: () => ({ r: { e: s.P.f + ' per second', i: s.P.f + ' per second', p: stiff() ? '2–3 × air' : '22 × air', h: stiff() ? 'very faint' : s.P.q === 'loud' ? 'loud tone' : 'soft tone' }, table: { head: ['', { t: 'Eardrum', c: 'cyan' }, { t: 'Stirrup foot', c: 'amber' }], rows: [['Area', '55 mm²', '3.2 mm²'], ['Movement', 'larger', 'smaller'], ['Pressure', '1 ×', stiff() ? '2–3 ×' : 'about 22 ×']] },
          verdict: stiff() ? ['equation', 'The stirrup is stuck', 'The eardrum still vibrates, but almost nothing reaches the liquid. The person hears badly.'] : [s.done ? 'equation rest' : 'equation', on() ? 'All parts vibrate ' + s.P.f + ' times per second' : 'Small bones, strong push', 'Liquid is much harder to move than air. That is why the bones must make the pressure bigger.'] }),
        labels: [{ cls: 'amber', pr: 8, text: 'Eardrum', at: vec(() => r.at.drum), lift: 14 }, { cls: 'gold', pr: 8, text: 'Hammer', at: vec(() => r.at.hammer), lift: 24 }, { cls: 'gold', pr: 8, text: 'Anvil', at: vec(() => r.at.anvil), lift: 24 }, { cls: 'gold', pr: 9, text: 'Stirrup', at: vec(() => r.at.stirrup), lift: -26 }, { cls: 'cyan', pr: 5, text: 'Cochlea', at: vec(() => r.at.cochlea), lift: 0 }, { cls: 'teal', pr: 6, text: () => on() ? 'Sound' : '', at: vec(() => r.at.wave), lift: 30 }] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 3 ---------- */
  const F3 = LAB.F3 = [100, 200, 500, 1000, 2000, 5000, 10000, 15000], pitch = f => f < 300 ? 'low' : f < 2500 ? 'medium' : 'high', mm = f => F(35 * LAB.place(f), 0);
  LAB.tabs.push({
    nav: 'Cochlea', title: 'Every pitch has its own place', startLabel: 'Play the tone', again: 'Play again', hold: 1.4, table: true, tableTitle: 'Your measurements',
    explain: 'The cochlea is a coiled tube, like the shell of a snail. Here its roof is taken off. A thin ribbon runs along it. A wave travels along the ribbon and becomes biggest at one place. That place tells the brain the pitch.',
    params: [{ key: 'i', type: 'range', label: 'Frequency', min: 0, max: 7, step: 1, fmt: v => HZ(F3[v]), def: 3 }, { key: 'n', type: 'choice', label: 'Tones', def: 1, options: [opt(1, 'One tone'), opt(2, 'Add 3000 Hz')] }],
    reads: [{ k: 'f', label: 'Frequency', c: 'cyan' }, { k: 'p', label: 'Pitch' }, { k: 'd', label: 'Place from the entrance', c: 'amber' }, { k: 'h', label: 'Hair cells at work', c: 'teal' }],
    steps: ['Play 1000 Hz. Find the place where the ribbon glows orange.', 'Move the slider to 15 000 Hz. Does the place move to the entrance or to the tip?', 'Now play 100 Hz. Where is the place of low tones?', 'Add a second tone. Why can you hear both at the same time?', 'Look at the yellow signals: they leave from the glowing place only.'],
    remember: ['High tones are detected near the entrance, low tones near the tip of the cochlea.', 'Hair cells sit on the ribbon. They turn its movement into electrical signals for the nerve.', 'The stretched-out ribbon would be about 35 mm long.'],
    auto: [{ set: { i: 6, n: 1 }, say: 'High tone: the ribbon moves most near the entrance.' }, { set: { i: 3, n: 1 }, say: '1000 Hz: a place farther inside.' }, { set: { i: 0, n: 1 }, say: 'Low tone: the wave runs almost to the tip.' }, { set: { i: 1, n: 2 }, say: 'Two tones, two places at the same time.' }],
    note: 'Greatly enlarged and strongly slowed down; every tone is shown at the same slow pace. The movement is drawn far too large and only a few of about 15 000 hair cells are shown. Real cochleas are filled with liquid and closed. Place calculated with Greenwood’s formula.',
    build() {
      const s = LAB.stage(), r0 = LAB.rigs.coch(s, -.44), mon = s.display(W, -.80, -.34), got = {}, fr = () => F3[s.P.i], st = r0.start; r0.start = P => st({ get f() { return F3[P.i]; }, get n() { return P.n; } }); const ok = () => r0.env(s.t) > .6;
      Object.assign(s, { cam: { target: [.02, .60, 0], dir: [.08, .60, 1], w: 3.0, h: 1.80, wNarrow: 3.1, tNarrow: [.02, .46, 0] }, clear() { wipe(got); }, manual() { s.clear(); s.reset(); }, targets: () => [r0.g], onParam: live(s, T0 + 2),
        sync() { r0.draw(s.t); const f = fr(), e = ok(); if (manual() && e) keep(got, f, [HZ(f), pitch(f), mm(f) + ' mm']); LAB.graph(mon, [f, s.P.n, e, Object.keys(got)].join('|'), { title: 'Where the ribbon moves most', x: [0, 35], y: [0, 1.15], xt: [0, 5, 10, 15, 20, 25, 30, 35], yt: [0, 1], fy: v => v ? 'much' : 'none', c: C.P, f: v => e ? min(1.1, .01 + r0.size(v / 35)) : .01, pts: e ? [[35 * LAB.place(f), 1.01, C.E, HZ(f), LAB.place(f) > .6 ? -24 : 24]] : [], foot: 'mm from the entrance (0) to the tip (35)' }); },
        read: () => ({ r: { f: HZ(fr()) + (s.P.n === 2 ? ' + 3000 Hz' : ''), p: pitch(fr()), d: mm(fr()) + ' mm' + (s.P.n === 2 ? ' and ' + mm(3000) + ' mm' : ''), h: ok() ? s.P.n === 2 ? 'at two places' : 'at one place' : '–' }, table: { head: [{ t: 'Frequency', c: 'cyan' }, 'Pitch', { t: 'Place', c: 'amber' }], rows: last(got, 6, ['–', '–', '–']) },
          verdict: s.t <= T0 ? ['equation', 'The ribbon is at rest', 'Predict: does a high tone act near the entrance or near the tip?'] : [s.done ? 'equation rest' : 'equation', `${HZ(fr())}: ${mm(fr())} mm from the entrance`, s.P.n === 2 ? 'Two tones move two places. The nerve reports both, so you hear both.' : fr() > 2500 ? 'Here the ribbon is narrow and stiff. It answers to fast vibrations.' : fr() < 300 ? 'Near the tip the ribbon is wide and soft. It answers to slow vibrations.' : 'Medium tones have their place in the middle.'] }),
        labels: [{ cls: 'gold', pr: 9, text: () => ok() ? HZ(fr()) : '', at: vec(() => r0.at.p), lift: 26 }, { cls: 'net', pr: 8, text: () => ok() && s.P.n === 2 ? '3000 Hz' : '', at: vec(() => r0.at.p2), lift: 26 }, { cls: 'amber', pr: 7, text: 'Entrance: high tones', at: vec(() => r0.at.base), lift: -14 }, { cls: 'cyan', pr: 7, text: 'Tip: low tones', at: vec(() => r0.at.tip), lift: 60 }] });
      return LAB.source(s, () => r0);
    }
  });

  /* ---------- 4 ---------- */
  const F4 = LAB.F4, zone = f => f < 20 ? 'infrasound' : f > 20000 ? 'ultrasound' : 'audible';
  LAB.tabs.push({
    nav: 'Hearing range', title: 'Who can hear it?', startLabel: 'Play the sound', again: 'Play again', hold: 1.4, table: true, tableTitle: 'Who hears this frequency?',
    explain: 'Each coloured bar shows the frequencies that one listener can hear. Choose a frequency. The red gate moves there, and the bar of everyone who hears it lights up.',
    params: [{ key: 'i', type: 'range', label: 'Frequency', min: 0, max: F4.length - 1, step: 1, fmt: v => HZ(F4[v]), def: 6 }],
    reads: [{ k: 'f', label: 'Frequency', c: 'cyan' }, { k: 'z', label: 'This is', c: 'amber' }, { k: 'n', label: 'Listeners who hear it', c: 'teal' }, { k: 'y', label: 'Can you hear it?' }],
    steps: ['Set 1000 Hz and play it. Who hears it?', 'Go up to 15 000 Hz. Who has stopped hearing it?', 'Set 25 000 Hz. Why does a dog come when you hear nothing?', 'Go down to 10 Hz. What is this kind of sound called?', 'Read the limits of human hearing from the scale.'],
    remember: ['People with good hearing can hear from about 20 Hz to 20 000 Hz.', 'Below 20 Hz: infrasound. Above 20 000 Hz: ultrasound.', 'With age we lose the highest tones first.'],
    auto: [{ set: { i: 6 }, say: '1000 Hz: only the bat misses it.' }, { set: { i: 10 }, say: '15 000 Hz: too high for the older person.' }, { set: { i: 12 }, say: '25 000 Hz: ultrasound. The dog hears it, we do not.' }, { set: { i: 0 }, say: '10 Hz: infrasound. Nobody here hears it well.' }],
    note: 'Rounded typical ranges; single people and animals differ, and sources give slightly different limits. Dolphins hear under water. The scale grows by 10 × from line to line. Sound rings are symbols, the same for all frequencies. You hear only 20 Hz to 20 000 Hz, and small loudspeakers play the lowest and highest tones badly. Never turn the volume up to hear them.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.range(s, -.42), mon = s.display(W, -.84, -.34), f = () => r.f(), who = () => LAB.EARS.filter((e, i) => r.hears(i));
      Object.assign(s, { cam: { target: [.0, .57, 0], dir: [.06, .46, 1], w: 3.0, h: 1.66, wNarrow: 3.1, tNarrow: [.04, .52, 0] }, manual() { s.reset(); }, targets: () => [r.g], onParam: () => 'play',
        sync() { r.draw(s.t); const z = zone(f()); LAB.board(mon, s.P.i, { title: 'Tone generator', rows: [['Frequency', HZ(f()), C.E], ['Kind of sound', z.toUpperCase(), z === 'audible' ? OK : C.H], ['Listeners', who().length + ' of 6', C.K]], foot: z === 'audible' ? '20 Hz to 20 000 Hz' : 'outside our range', px: 42 }); },
        read: () => { const z = zone(f()), q = who().map(e => e[0].toLowerCase()); return { r: { f: HZ(f()), z, n: q.length + ' of 6', y: z !== 'audible' ? 'no' : f() > 12000 ? 'if your ears are young' : f() < 50 ? 'barely, very deep' : 'yes' }, table: { head: ['Listener', { t: 'Range', c: 'cyan' }, 'Hears it?'], rows: LAB.EARS.map(([n, a, b], i) => [n, a + ' – ' + HZ(b), r.hears(i) ? 'yes' : 'no']) },
          verdict: [s.done ? 'equation rest' : 'equation', z === 'audible' ? `${HZ(f())} is audible sound` : `${HZ(f())} is ${z}`, q.length ? 'Heard by: ' + q.join(', ') + '.' : 'None of these listeners hears it. Elephants come closest, from about 16 Hz.'] }; },
        labels: [{ cls: 'amber', pr: 9, text: () => HZ(f()), at: vec(() => r.at.gate), lift: 8 }, { pr: 5, text: 'Loudspeaker', at: vec(() => r.at.spk), lift: 10 }] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 5 ---------- */
  const N5 = LAB.NOISES, H5 = LAB.H5, dur = h => h > 24 ? 'no limit' : h >= 1.95 ? F(h, 0) + ' h' : h >= .1 ? F(h * 60, 0) + ' min' : F(h * 60, 1) + ' min';
  LAB.tabs.push({
    nav: 'Safe hearing', title: 'Too loud, too long: lost for ever', startLabel: 'Play the days', again: 'Play again', hold: 1.6, table: true, tableTitle: 'Your measurements',
    explain: 'These are hair cells of the cochlea, enlarged thousands of times. Sound makes their fine hairs sway. If it is too loud for too long, day after day, the hairs break. They do not grow again.',
    params: [{ key: 's', type: 'choice', label: 'Sound', def: 'talk', physical: true, options: Object.entries(N5).map(([k, q]) => opt(k, `${q[0]} ${q[1]} dB`)) }, { key: 'h', type: 'range', label: 'Time every day', min: 0, max: 5, step: 1, fmt: v => dur(H5[v]), def: 3, physical: true }, { key: 'm', type: 'choice', label: 'Ear protection', def: 0, physical: true, options: [opt(0, 'None'), opt(1, 'Ear muffs −25 dB')] }],
    reads: [{ k: 'l', label: 'Level at the ear', c: 'amber' }, { k: 't', label: 'Safe time per day', c: 'teal' }, { k: 'd', label: 'Your time per day', c: 'cyan' }, { k: 'c', label: 'Damaged hair cells', c: 'net' }],
    steps: ['Start with talking for 2 hours a day. Do the hairs break?', 'Choose loud earphones for 2 hours. Watch what happens over the years.', 'Shorten the time to 15 minutes. Is this safe?', 'Set 2 hours again and put on the ear muffs.', 'Find the rule: how does the safe time change when the level grows by 3 dB?'],
    remember: ['Loudness is measured in decibels (dB). 10 dB more means 10 times the sound intensity.', '85 dB is safe for about 8 hours a day. Every 3 dB more halves the time.', 'Broken hair cells do not grow again. Turn down earphones, take breaks, protect your ears.'],
    auto: [{ set: { s: 'talk', h: 3, m: 0 }, say: 'Talking: the hairs sway gently. No damage.' }, { set: { s: 'music', h: 3, m: 0 }, say: 'Loud earphones for 2 hours a day: hairs break.' }, { set: { s: 'music', h: 3, m: 1 }, say: 'With 25 dB less at the ear, the hair cells stay healthy.' }],
    note: 'Time-lapse: one run stands for many years of such days. Safe times follow the 85 dB / 3 dB rule for noise at work (NIOSH). How many cells break is only an estimate and differs from person to person. Hairs and swaying are drawn larger than real. All sounds are played softly; no sound here has its real level.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.hair(s, -.42), mon = s.display(W, -.84, -.34), got = {}, safe = () => LAB.safe(r.L()), bad = () => round(100 * r.lost(s.done ? 99 : s.t) / r.N), over = () => r.bad() > 0;
      Object.assign(s, { cam: { target: [.0, .57, 0], dir: [.10, .38, 1], w: 3.0, h: 1.70, wNarrow: 3.1, tNarrow: [.04, .54, 0] }, clear() { wipe(got); }, manual() { s.clear(); s.reset(); }, targets: () => [r.g], after() { if (manual()) keep(got, JSON.stringify(s.P), [r.L() + ' dB', dur(r.h()), dur(safe()), bad() + ' %']); },
        sync() { r.draw(s.t); LAB.board(mon, [JSON.stringify(s.P), bad()].join('|'), { title: 'Hearing check', rows: [['Level at the ear', r.L() + ' dB', r.L() > 85 ? C.H : C.E], ['Safe time per day', dur(safe()), C.P], ['Damaged hair cells', bad() + ' %', bad() ? C.H : OK]], foot: over() ? 'TOO LOUD FOR TOO LONG' : 'SAFE', px: 42 }); },
        read: () => ({ r: { l: r.L() + ' dB', t: dur(safe()), d: dur(r.h()), c: bad() + ' %' }, table: { head: [{ t: 'Level', c: 'amber' }, { t: 'Time', c: 'cyan' }, { t: 'Safe time', c: 'teal' }, { t: 'Damaged', c: 'net' }], rows: last(got, 5, ['–', '–', '–', '–']) },
          verdict: s.t <= T0 ? ['equation', `${N5[s.P.s][0]}: ${r.L()} dB at the ear`, `Predict: is ${dur(r.h())} every day safe?`] : over() ? ['equation', `${dur(r.h())} is longer than the safe ${dur(safe())}`, 'Hairs break and stay broken. The person will hear less, first the high tones.'] : ['equation rest', 'Safe for the hair cells', safe() > 24 ? 'At this level the hairs only sway gently.' : `Up to ${dur(safe())} a day is allowed at ${r.L()} dB.`] }),
        labels: [{ cls: 'gold', pr: 8, text: 'Fine hairs', at: vec(() => r.at.b), lift: 22 }, { cls: 'cyan', pr: 6, text: 'Hair cell', at: vec(() => r.at.cell), lift: -10 }, { cls: 'net', pr: 9, text: () => r.n ? 'Broken for ever' : '', at: vec(() => r.at.bad), lift: 34 }, { cls: 'teal', pr: 7, text: () => s.P.m ? 'Ear muffs' : '', at: vec(() => r.at.mu), lift: 8 }] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 6 ---------- */
  const won = new Set(), KEYS = [1, 2, 3, 4, 5], ABC = ['A', 'B', 'C'], MIS = {
    1: { n: 'Signals', g: 'ear', X: -.40, P: { k: -1, a: 0 }, win: { k: 4, a: 0 }, q: 'Which part of the ear turns vibrations into electrical signals?', o: ['Eardrum', 'Cochlea', 'Ear canal'], ok: 1, why: 'The hair cells in the cochlea make electrical signals. The nerve carries them to the brain.', no: 'This part still only vibrates or guides sound. Follow the way farther inside.' },
    2: { n: 'Elephant', g: 'range', X: -.42, P: { v0: 16 }, q: 'An elephant calls with 16 Hz. Why does a person nearby not hear this tone?', o: ['It is infrasound', 'It is ultrasound', 'It is too fast'], ok: 0, why: '16 Hz is below 20 Hz, the lower limit of human hearing. This is infrasound.', no: 'Compare 16 Hz with the human range from 20 Hz to 20 000 Hz.' },
    3: { n: 'Whistle', g: 'range', X: -.42, P: { v0: 23000 }, q: 'A dog whistle has 23 000 Hz. Who can hear it?', o: ['Child and dog', 'Only the child', 'Dog, but no people'], ok: 2, why: '23 000 Hz is ultrasound for us, but a dog hears up to about 45 000 Hz.', no: 'The upper limit of human hearing is about 20 000 Hz.' },
    4: { n: 'Workshop', g: 'hair', X: -.42, P: { s: 'traffic', L: 91, hh: 8, m: 0 }, win: { s: 'traffic', L: 91, hh: 2, m: 0 }, q: '85 dB is safe for 8 hours a day. Every 3 dB more halves the time. How long is 91 dB safe?', o: ['4 hours', '2 hours', '1 hour'], ok: 1, why: '91 dB is 2 × 3 dB more than 85 dB. So halve twice: 8 h → 4 h → 2 h.', no: 'How many steps of 3 dB lie between 85 dB and 91 dB? Halve the time for each step.' },
    5: { n: 'Hearing aid', g: 'ear', X: -.40, P: { k: -1, a: 1 }, win: { k: -1, a: 2 }, q: 'In which order does sound pass through a hearing aid?', o: ['Loudspeaker → microphone → amplifier', 'Amplifier → loudspeaker → microphone', 'Microphone → amplifier → loudspeaker'], sh: ['speaker → mic → amplifier', 'amplifier → speaker → mic', 'mic → amplifier → speaker'], ok: 2, why: 'The microphone turns sound into an electrical signal, the amplifier makes it stronger, the loudspeaker turns it back into sound.', no: 'First the aid has to pick up the sound. At the end it has to give sound to the ear.' }
  };
  LAB.tabs.push({
    nav: 'Challenge', title: 'Test your ears and your brain', startLabel: 'Play the scene', again: 'Play it again', pips: 5, hold: 1.4, explain: 'Five short problems about hearing. Think first, then choose A, B or C. Play the scene as often as you like.',
    params: [{ key: 'k', type: 'choice', label: 'Problem', def: 1, physical: true, options: KEYS.map(v => opt(v, v + ' ' + MIS[v].n)) }, { key: 'ans', type: 'choice', label: 'Your answer', def: -1, options: ABC.map((q, i) => opt(i, q)) }, { key: 'go', type: 'pad', label: 'Continue', options: [opt('next', 'Next problem')] }],
    reads: [{ k: 'a', label: 'A' }, { k: 'b', label: 'B' }, { k: 'c', label: 'C' }, { k: 'y', label: 'Your answer', c: 'net' }],
    steps: ['Read the problem in the box below.', 'Play the scene and look for a clue.', 'Remember what you found in tabs 1 to 5.', 'Choose A, B or C. Can you solve all five?'],
    remember: ['We hear from about 20 Hz to 20 000 Hz.', 'Eardrum: vibration. Cochlea: electrical signals. Brain: hearing.', 'Loud and long is dangerous. Broken hair cells do not grow again.'],
    auto: KEYS.map(k => ({ set: { k, ans: -1 }, say: ['', 'Where do electrical signals begin?', 'Why can we not hear this elephant?', 'Who hears the dog whistle?', 'How long is 91 dB safe?', 'How does a hearing aid work?'][k] })),
    note: 'Every scene has its own scale and simplifications, as in tabs 1 to 5. All sounds are played softly. Problems 2 and 3 are silent, because people cannot hear these frequencies.',
    build() {
      const s = LAB.stage(), mon = s.display(W, -.84, -.34), m = () => MIS[s.P.k], good = () => s.P.ans === m().ok, own = {}, rig = {}; for (const k of KEYS) { const q = MIS[k], r = own[q.g] || (own[q.g] = LAB.rigs[q.g](s, q.X)); rig[k] = r; if (!r.st0) { r.st0 = r.start; r.start = () => r.st0(s.P ? good() && m().win || m().P : q.P); } r.start(); r.draw(0); r.g.visible = false; } const cur = () => rig[s.P.k], show = () => { for (const k in own) own[k].g.visible = own[k] === cur(); };
      const L = { 1: () => ['Outer ear', 'outer'], 2: () => ['16 Hz', 'gate'], 3: () => ['23 000 Hz', 'gate'], 4: () => ['Hair cells', 'b'], 5: () => good() ? ['Hearing aid', 'aid'] : ['Hears weakly', 'outer'] }, no = [0, -9, 0];
      Object.assign(s, { cam: { target: [-.02, .56, 0], dir: [-.06, .36, 1], w: 3.05, h: 1.64, wNarrow: 3.15, tNarrow: [.04, .58, 0] }, passed: () => won, manual() { s.P.ans = -1; s.reset(); }, targets: () => [cur().g],
        onParam(k) { if (k === 'k') { s.P.ans = -1; s.reset(); return ''; } if (good()) won.add(s.P.k); return 'play'; }, action(k, a) { if (a === 'next') { s.P.k = s.P.k % 5 + 1; s.P.ans = -1; s.reset(); return 'stop'; } },
        sync() { const q = m(), g = good(); show(); cur().draw(s.t); LAB.board(mon, s.P.k + '|' + s.P.ans, { title: `Problem ${s.P.k}: ${q.n}`, rows: (q.sh || q.o).map((o, i) => [ABC[i], o, s.P.ans === i ? g ? OK : C.H : C.T]), foot: s.P.ans < 0 ? 'A, B or C?' : g ? 'CORRECT' : 'NOT YET' }); },
        read() { const q = m(); return { r: { a: q.o[0], b: q.o[1], c: q.o[2], y: s.P.ans < 0 ? 'Not yet' : ABC[s.P.ans] }, verdict: s.P.ans < 0 ? ['equation', `Problem ${s.P.k}: ${q.n}`, q.q] : good() ? ['equation rest', 'Correct', q.why] : ['equation', 'Not yet', q.no] }; },
        labels: [{ cls: 'amber', pr: 7, text: () => L[s.P.k]()[0], at: vec(() => cur().at[L[s.P.k]()[1]] || no), lift: 16 }, { cls: 'cyan', pr: 9, text: () => s.P.k === 1 && good() ? 'Cochlea' : '', at: vec(() => cur().at.cochlea || no), lift: -16 }] });
      return LAB.source(s, cur);
    }
  });
})();
/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['ear', 'bones', 'cochlea', 'range', 'safe', 'challenge'];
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
    if (!['dais', 'kit', 'tools', 'speakerfull', 'ear6', 'cochlea6', 'hair6', 'muffs6', 'range6'].every(k => window.LAB_ASSETS && LAB_ASSETS[k])) { const m = $('msg'); m.hidden = false; m.textContent = 'The laboratory could not be loaded. Keep the assets folder next to index.html.'; return; }
    $('zin').onclick = () => E.zoom(.8); $('zout').onclick = () => E.zoom(1.25); $('home').onclick = () => E.home();
    $('gl').addEventListener('keydown', e => { const f = { ArrowLeft: () => E.orbit(-.12, 0), ArrowRight: () => E.orbit(.12, 0), ArrowUp: () => E.orbit(0, -.08), ArrowDown: () => E.orbit(0, .08), '+': () => E.zoom(.8), '=': () => E.zoom(.8), '-': () => E.zoom(1.25), '0': () => E.home(), ' ': A.play }[e.key]; if (f) { e.preventDefault(); f(); } });
    new IntersectionObserver(x => { visible = x[x.length - 1].isIntersecting; E.dirty = true; }).observe($('stage'));
    document.addEventListener('visibilitychange', () => { E.dirty = true; if (document.hidden) LAB.sound.hush(); });
    A.select(0); A.ready = true; requestAnimationFrame(frame);
  }
  start();
})();
