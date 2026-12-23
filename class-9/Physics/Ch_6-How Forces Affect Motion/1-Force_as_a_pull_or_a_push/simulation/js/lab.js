/* Force as a push or a pull lab. Needs three.js r128 (three.min.js). Includes three.js r128 example add-ons (MIT). */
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
  let ldr, fxaa, mirCam, mirRT, barH = 0, lvl = 0, R, cam, ctl, rt, bloom, quad, canvas, box, overlay, sim = null, W = 1, H = 1, pr = 1, bloomOn = true, envRT, zoomTo = null, flying = null, moved = false;
  /* Polished floor: the scene is drawn once more from below the floor and mixed into the floor material. */
  E.mirror = { tex: { value: null }, mat: { value: new T.Matrix4() }, on: { value: 1 } };
  E.polished = (m, k = .5) => { m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { mTex: E.mirror.tex, mMat: E.mirror.mat, mOn: E.mirror.on, mK: { value: k } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mMat;varying vec4 vMir;varying vec3 vMp;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 mw=modelMatrix*vec4(transformed,1.);vMp=mw.xyz;vMir=mMat*mw;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D mTex;uniform float mOn,mK;varying vec4 vMir;varying vec3 vMp;').replace('#include <dithering_fragment>', `if(mOn>.5){vec2 q=vMir.xy/vMir.w;vec3 r=vec3(0.);float w=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){float g=exp(-float(i*i+j*j)*.3);r+=min(texture2D(mTex,q+vec2(float(i)*.0016,float(j)*.0034)).rgb,vec3(3.))*g;w+=g;}
      vec3 V=normalize(cameraPosition-vMp);float f=.22+.78*pow(1.-clamp(V.y,0.,1.),3.);gl_FragColor.rgb+=r/w*f*mK;}\n#include <dithering_fragment>`);
  }; return m; };
  function drawMirror() {
    const y = sim.mirror.y, t = ctl.target, c = cam.position; mirCam.fov = cam.fov * 1.12; mirCam.aspect = cam.aspect; mirCam.near = cam.near; mirCam.far = cam.far; mirCam.updateProjectionMatrix();
    mirCam.position.set(c.x, 2 * y - c.y, c.z); mirCam.up.set(0, 1, 0).applyQuaternion(cam.quaternion); mirCam.up.y *= -1; mirCam.lookAt(t.x, 2 * y - t.y, t.z); mirCam.updateMatrixWorld();
    E.mirror.mat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mirCam.projectionMatrix).multiply(mirCam.matrixWorldInverse);
    const h = sim.mirror.hide.filter(o => o.visible); h.forEach(o => { o.visible = false; }); R.setRenderTarget(mirRT); R.clear(); R.render(sim.scene, mirCam); h.forEach(o => { o.visible = true; });
  }
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const v = new T.Vector3();

  function envScene() { // light strips of the hall, used only for reflections
    const s = new T.Scene(), add = (c, i, w, h, p) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){gl_FragColor=vec4(mix(vec3(.02,.028,.04),vec3(.10,.15,.21),smoothstep(-.3,1.,p.y)),1.);\n#include <encodings_fragment>\n}' })));
    add(0xffffff, 9, 9, 3, [4, 11, 6]); add(0xe6f4ff, 7, 12, 1.2, [-3, 12, -2]); add(0x9fdcff, 5, 1, 9, [-13, 4, 3]); add(0x9fdcff, 4, 1, 9, [13, 4, -2]); add(0xffd9a8, 2.2, 12, 2, [0, 1.5, -13]); add(0xcfe8ff, 3, 1.2, 8, [9, 5, 11]);
    return s;
  }
  /* Reflections of the room lights. Drawn again if the browser takes the graphics context away and gives it back. */
  const stages = new Set(), lit = () => { const pm = new T.PMREMGenerator(R), es = envScene(); envRT = pm.fromScene(es, .03); pm.dispose(); es.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); stages.forEach(s => { s.environment = envRT.texture; }); };
  E.init = (cv, stage, ov) => {
    canvas = cv; box = stage; overlay = ov;
    R = E.renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    R.setClearColor(0, 0); R.toneMapping = T.NoToneMapping; R.outputEncoding = T.LinearEncoding;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.info.autoReset = false;
    pr = Math.min(devicePixelRatio || 1, 1.5);
    lit();
    cam = E.camera = new T.PerspectiveCamera(28, 1, .1, 400);
    ctl = E.controls = new T.OrbitControls(cam, canvas);
    ctl.enableDamping = true; ctl.dampingFactor = .09; ctl.rotateSpeed = .6; ctl.panSpeed = .7; ctl.zoomSpeed = .7;
    ctl.addEventListener('start', () => { moved = true; zoomTo = null; flying = null; });
    ctl.addEventListener('change', () => { E.dirty = true; });
    const two = R.capabilities.isWebGL2;
    rt = new (two ? T.WebGLMultisampleRenderTarget : T.WebGLRenderTarget)(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat });
    mirCam = new T.PerspectiveCamera(); mirRT = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); E.mirror.tex.value = mirRT.texture;
    bloom = new T.UnrealBloomPass(new T.Vector2(64, 64), .22, .5, 1.3);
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
    ldr = new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter }); // edge smoothing after tone mapping
    fxaa = new T.FullScreenQuad(new T.ShaderMaterial({ uniforms: { t: { value: ldr.texture }, p: { value: new T.Vector2() } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D t;uniform vec2 p;const vec3 L=vec3(.299,.587,.114);
        void main(){vec3 m=texture2D(t,u).rgb;float a=dot(texture2D(t,u+vec2(-1.,-1.)*p).rgb,L),b=dot(texture2D(t,u+vec2(1.,-1.)*p).rgb,L),c=dot(texture2D(t,u+vec2(-1.,1.)*p).rgb,L),d=dot(texture2D(t,u+vec2(1.,1.)*p).rgb,L),e=dot(m,L);
        float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));if(hi-lo<max(.06,hi*.16)){gl_FragColor=vec4(m,1.);return;}vec2 q=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=max((a+b+c+d)*.03125,.0078);q=clamp(q/(min(abs(q.x),abs(q.y))+r),-8.,8.)*p;
        vec3 A=.5*(texture2D(t,u+q*(-.16667)).rgb+texture2D(t,u+q*.16667).rgb),B=A*.5+.25*(texture2D(t,u-q*.5).rgb+texture2D(t,u+q*.5).rgb);float l=dot(B,L);gl_FragColor=vec4(mix(m,l<lo||l>hi?A:B,.8),1.);}` }));
    new ResizeObserver(() => E.resize()).observe(box);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); E.lost = true; document.body.classList.add('gl-lost'); });
    canvas.addEventListener('webglcontextrestored', () => { E.lost = false; document.body.classList.remove('gl-lost'); lit(); if (sim) { E.resize(); E.render(); } });
    E.resize();
  };
  /* A scene with the shared studio light rig. span = width in metres that shadows must cover. */
  E.stage = (span, o = {}) => {
    const s = new T.Scene(); s.environment = envRT.texture; stages.add(s); s.background = o.space ? new T.Color(0x01040c) : new T.Color(0x060b14);
    if (!o.space) {
      s.add(new T.HemisphereLight(0xa9cbe8, 0x10151d, .42));
      const k = new T.DirectionalLight(0xfff4e6, 1.55), L = span; k.position.set(-L * .32, L * .95, L * .5); k.castShadow = true;
      k.shadow.mapSize.set(2048, 2048); const c = k.shadow.camera; c.left = -L * .62; c.right = L * .62; c.top = L * .45; c.bottom = -L * .45; c.near = L * .1; c.far = L * 2.2; k.shadow.bias = -.0004; k.shadow.normalBias = L * .0012; k.shadow.radius = 4;
      const r = new T.DirectionalLight(0x59b4ff, .95); r.position.set(L * .5, L * .4, -L * .7); s.add(k, r);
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
    cam.near = q.d * .02; cam.far = Math.max(q.d * 12, 90); cam.updateProjectionMatrix();
    if (now || reduced()) { ctl.target.copy(q.t); cam.position.copy(q.p); ctl.update(); flying = null; } else flying = { u: 0, p0: cam.position.clone(), t0: ctl.target.clone(), ...q };
    E.dirty = true;
  };
  E.zoom = k => { moved = true; flying = null; const d = cam.position.distanceTo(ctl.target); zoomTo = K.clamp((zoomTo || d) * k, ctl.minDistance, ctl.maxDistance); E.dirty = true; };
  E.orbit = (da, dp) => { moved = true; flying = null; const o = cam.position.clone().sub(ctl.target), s = new T.Spherical().setFromVector3(o); s.theta += da; s.phi = K.clamp(s.phi + dp, ctl.minPolarAngle, ctl.maxPolarAngle); cam.position.copy(ctl.target).add(o.setFromSpherical(s)); E.dirty = true; };
  E.resize = () => {
    if (!R) return; const r = box.getBoundingClientRect(); W = Math.max(2, Math.round(r.width)); H = Math.max(2, Math.round(r.height)); 
    R.setPixelRatio(pr); R.setSize(W, H, false); const w = Math.round(W * pr), h = Math.round(H * pr); rt.setSize(w, h); bloom.setSize(w >> 1, h >> 1); ldr.setSize(w, h); fxaa.material.uniforms.p.value.set(1 / w, 1 / h); mirRT.setSize(w >> 1, h >> 1);
    if (sim && !moved) E.home(true); E.dirty = true; if (sim) E.render(); // a resized canvas is empty until it is drawn again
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
    const far = cam.position.distanceTo(ctl.target); cam.near = far > 11.5 ? far - 7.5 : ctl.maxDistance * .012; /* from outside the hall, look through its near wall */ cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const mir = sim.mirror && lvl < 1; E.mirror.on.value = mir ? 1 : 0; R.shadowMap.autoUpdate = true; if (mir) { drawMirror(); R.shadowMap.autoUpdate = false; } R.setRenderTarget(rt); rt.scissorTest = false; R.clear();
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
    R.setRenderTarget(ldr); quad.render(R); R.setRenderTarget(null); fxaa.render(R);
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
  E.tune = ms => { if (!E.adaptive) return; acc += ms; if (++cnt < 45) return; const a = acc / cnt; acc = cnt = 0; if (a > 34 && lvl < 3) { lvl++; if (lvl === 1) { pr = Math.min(pr, 1); E.dirty = true; E.resize(); } if (lvl === 2) bloomOn = false; if (lvl === 3) { pr = .75; plain(sim); E.resize(); } } E.stats.level = lvl; };
  E.disposeSim = s => { stages.delete(s.scene); s.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k] && m[k].isTexture && k !== 'envMap') m[k].dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); if (o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } }); };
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
    const P = { g, head, chest, body, arms, legs, stance: 0, phase: 0, seated: false };
    /* dist: distance walked over the supporting surface since the last call; speed sets the stride. */
    P.walk = (dist, speed) => {
      const sp = Math.abs(speed), amp = Math.max(P.stance, K.smooth(sp / .35)), S0 = K.clamp(.78 + .28 * sp, .78, 1.16);
      P.phase = (((P.phase + dist / S0) % 1) + 1) % 1; // a negative distance means walking backwards
      const ST = .56, half = S0 * ST / 2, feet = [];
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

/* ===== models/hall ===== */
/* The laboratory hall: polished floor, ribbed walls, windows, screens and the shared machine parts. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, E = LAB.engine;
  K.TAU = 2 * Math.PI; K.rad = d => d * Math.PI / 180; K.polar = (r, a, y = 0) => [r * Math.cos(a), y, -r * Math.sin(a)];
  K.PUSH = 0xff2f55; K.PULL = 0x2b95ff;
  const std = (k, o) => K.once(k, () => new T.MeshStandardMaterial(o)), phy = (k, o) => K.once(k, () => new T.MeshPhysicalMaterial(o));
  Object.assign(M, {
    shell: (c = 0xd9e1e8) => phy('shell' + c, { color: c, metalness: .1, roughness: .34, clearcoat: .8, clearcoatRoughness: .16, envMapIntensity: .9 }),
    frame: (c = 0x2a333f) => std('frame' + c, { color: c, metalness: .75, roughness: .42 }),
    steel: () => M.metal(0xc3ccd4, .22), chrome: () => M.metal(0xe6ecf0, .08), black: () => std('blk', { color: 0x12171d, metalness: .35, roughness: .5 }),
    copper: () => M.metal(0xd08a55, .3), cyan: (i = 1.6) => M.glow(0x46cfff, i), white: (i = 2) => M.glow(0xeaf6ff, i), gold: (i = 1.3) => M.glow(0xffb52e, i)
  });
  /* Screen with drawn content. set(key, draw) redraws only when the key changes. */
  K.screen = (w, h, px = 512, glow = .95) => {
    const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    const m = K.mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow, roughness: .18 }), null, null, false); let key = null;
    m.set = (k, draw) => { if (k === key) return; key = k; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#04121f'; g.fillRect(0, 0, c.width, c.height); draw(g, c.width, c.height); t.needsUpdate = true; }; return m;
  };
  K.say = (m, a, b, col = '#7fe3ff') => m.set(a + '|' + b + col, (g, w, h) => { g.strokeStyle = 'rgba(90,200,255,.45)'; g.lineWidth = h * .02; g.strokeRect(h * .05, h * .05, w - h * .1, h * .9); g.textAlign = 'center'; g.fillStyle = '#a9c8dc'; g.font = `600 ${h * .19}px system-ui,sans-serif`; g.fillText(a, w / 2, h * .31); g.fillStyle = col; g.font = `800 ${h * .42}px system-ui,sans-serif`; g.fillText(b, w / 2, h * .76); });
  /* Force arrow. Red = push, blue = pull. put(point, heading, length, kind) */
  K.force = r => {
    const g = new T.Group(), mk = c => { const a = K.arrow(c, r), m = a.children[0].material; m.color.multiplyScalar(.3); m.emissiveIntensity = .72; g.add(a); return a; }, a = mk(K.PUSH), b = mk(K.PULL);
    g.put = (p, dir, len, push) => { g.position.set(...p); g.rotation.set(0, dir, 0); a.visible = b.visible = false; const q = push ? a : b; if (len > 1e-4) q.setLen(len); }; return g;
  };

  /* Straight rod between two points, updated every frame */
  K.link = (mat, r) => { const m = K.mesh(new T.CylinderGeometry(r, r, 1, 10), mat, null, null, false), a = new T.Vector3(), b = new T.Vector3(), up = new T.Vector3(0, 1, 0); m.put = (p, q) => { a.set(...p); b.set(...q); m.position.copy(a).add(b).multiplyScalar(.5); b.sub(a); const L = b.length(); m.visible = L > 1e-4; m.scale.y = Math.max(L, 1e-4); m.quaternion.setFromUnitVectors(up, b.normalize()); }; return m; };

  const city = () => K.canvasTex(4096, 1024, (g, w, h) => {
    const r = K.rng(11), s = g.createLinearGradient(0, 0, 0, h); [[0, '#061028'], [.4, '#12315c'], [.62, '#3f6f9c'], [.72, '#d9925a'], [.76, '#f0b070'], [1, '#1a2a44']].forEach(q => s.addColorStop(...q)); g.fillStyle = s; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(255,255,255,${r() * .7})`; g.fillRect(r() * w, r() * h * .42, 1.6, 1.6); }
    for (let L = 0; L < 3; L++) { const c = [[62, 88, 120], [28, 48, 78], [9, 19, 38]][L]; g.fillStyle = `rgb(${c})`; let x = 0; g.beginPath(); g.moveTo(0, h);
      if (!L) { for (x = 0; x <= w; x += 8) g.lineTo(x, h * (.7 - .05 * Math.sin(x * .0046) - .035 * Math.sin(x * .0123 + 1) - .012 * Math.sin(x * .051))); g.lineTo(w, h); g.fill(); continue; }
      while (x < w) { const bw = 26 + r() * 74, bh = h * ((L === 1 ? .3 : .2) + r() * r() * (L === 1 ? .34 : .3)), y = h - bh; g.fillStyle = `rgb(${c})`; const k = r(); g.beginPath(); if (k < .3) { g.moveTo(x, h); g.lineTo(x + bw * .12, y); g.lineTo(x + bw * .5, y - bw * .55); g.lineTo(x + bw * .88, y); g.lineTo(x + bw, h); } else if (k < .5) { g.moveTo(x, h); g.quadraticCurveTo(x + bw * .2, y, x + bw * .5, y - 20); g.quadraticCurveTo(x + bw * .8, y, x + bw, h); } else g.rect(x, y, bw, bh); g.fill();
        for (let yy = y + 8; yy < h - 8; yy += 9) for (let xx = x + bw * .2; xx < x + bw * .8; xx += 7) if (r() < (L === 1 ? .16 : .24)) { g.fillStyle = r() < .7 ? `rgba(255,214,150,${.4 + r() * .6})` : 'rgba(130,220,255,.9)'; g.fillRect(xx, yy, 3.4, 3); }
        x += bw * (.75 + r() * .7); } }
  });
  const wave = (k) => K.once('wall' + k, () => new T.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveIntensity: .6, roughness: .2, emissiveMap: K.canvasTex(768, 512, (g, w, h) => {
    const r = K.rng(40 + k); g.fillStyle = '#04101c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(80,180,230,.16)'; for (let x = 0; x < w; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    if (k === 0) for (let j = 0; j < 3; j++) { g.strokeStyle = ['#54d5ff', '#ffb84a', '#ff5877'][j]; g.lineWidth = 4; g.beginPath(); for (let x = 30; x < w - 30; x += 4) g.lineTo(x, 110 + j * 145 + Math.sin(x * (.02 + j * .013)) * 42 * Math.exp(-(x / w) * j)); g.stroke(); }
    if (k === 1) for (let j = 0; j < 14; j++) { const v = 60 + r() * 330; g.fillStyle = j % 4 ? '#2aa5dc' : '#ffb84a'; g.fillRect(40 + j * 50, h - 40 - v, 30, v); }
    if (k === 2) { g.translate(w / 2, h / 2); for (let j = 1; j < 6; j++) { g.strokeStyle = `rgba(84,213,255,${1 - j * .15})`; g.lineWidth = j === 3 ? 10 : 3; g.beginPath(); g.arc(0, 0, j * 40, j, j + 4.4); g.stroke(); } g.fillStyle = '#ffb84a'; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); }
  }) }));
  const tiles = () => K.canvasTex(2048, 2048, (g, w) => {
    const r = K.rng(3), c = w / 2; g.fillStyle = '#1c2530'; g.fillRect(0, 0, w, w); const n = 26, q = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 25 + r() * 12 | 0; g.fillStyle = `rgb(${v},${v + 9},${v + 19})`; g.fillRect(i * q + 2, j * q + 2, q - 4, q - 4); if (r() < .1) { g.fillStyle = 'rgba(120,150,175,.13)'; for (let k = 0; k < 6; k++) g.fillRect(i * q + 12, j * q + 12 + k * 10, q - 24, 4); } }
    K.noise(g, w, w, 26000, 8, .05); g.strokeStyle = '#0b1017'; g.lineWidth = 16; for (const R of [.36, .7]) { g.beginPath(); g.arc(c, c, c * R, 0, 7); g.stroke(); }
  });
  /* y: floor height. The hall stands on the ground, so gravity acts as usual. */
  LAB.hall = (sim, o = {}) => {
    const y = o.y || 0, R = 14, H = 7.2, N = 24, W = 2 * R * Math.tan(Math.PI / N), g = new T.Group(), b = new K.Batch(), root = sim.root; g.position.y = y; root.add(g);
        for (let i = 0; i < N; i++) {
      const a = (i > N / 2 ? i - N : i) * K.TAU / N, k = Math.abs(i > N / 2 ? i - N : i), c = Math.cos(a), s = Math.sin(a);
      const at = (geo, mat, x, yy, z, ns) => b.add(geo, mat, [s * (R - z) + c * x, yy, -c * (R - z) + s * x], [0, -a, 0], [1, 1, 1], ns);
      const win = k <= 2, scr = k === 3 || k === 4;
      at(K.once('h-kick', () => K.rbox(W, .34, .5, .06, 1)), M.black(), 0, .17, .1); at(K.once('h-kl', () => K.box(W - .5, .03, .02)), M.cyan(1.3), 0, .37, .32, true);
      at(K.once('h-low', () => K.rbox(W - .42, 1.0, .2, .07, 1)), M.shell(0x77869a), 0, .95, .1); at(K.once('h-low2', () => K.rbox(W - 1.1, .5, .06, .05, 1)), M.frame(), 0, .95, .22);
      if (win) { for (const e of [1.52, 4.62]) at(K.once('h-sill', () => K.rbox(W - .3, .16, .36, .05, 1)), M.shell(0xb4bfca), 0, e, .12); at(K.once('h-mul', () => K.rbox(.06, 3, .1, .02, 1)), M.frame(), 0, 3.07, .05); }
      else {
        at(K.once('h-back', () => K.box(W, 3.3, .1)), M.black(), 0, 3.1, -.08);
        if (scr) { at(K.once('h-sf', () => K.rbox(2.9, 2.0, .16, .06, 1)), M.frame(), 0, 3.15, .1); b.add(new T.PlaneGeometry(2.7, 1.8), wave((i + 1) % 3), [s * (R - .19), 3.15, -c * (R - .19)], [0, -a, 0], [1, 1, 1], true); }
        else for (let j = 0; j < 4; j++) at(K.once('h-lou', () => K.rbox(W - .55, .62, .16, .06, 1)), j === 1 ? M.shell(0x46566a) : M.shell(0x66768a), 0, 1.98 + j * .74, .06);
      }
      at(K.once('h-up', () => K.rbox(W - .3, .9, .3, .08, 1)), M.shell(0x8795a6), 0, 5.2, .14); at(K.once('h-ul', () => K.box(W - .9, .07, .02)), M.white(1.5), 0, 4.86, .32, true);
      at(K.once('h-top', () => K.box(W, 1.6, .1)), M.black(), 0, 6.4, 0);
      const a2 = a + K.TAU / N / 2, c2 = Math.cos(a2), s2 = Math.sin(a2), rib = (geo, mat, x, yy, z, ns) => b.add(geo, mat, [s2 * (R + .1 - z) + c2 * x, yy, -c2 * (R + .1 - z) + s2 * x], [0, -a2, 0], [1, 1, 1], ns);
      rib(K.once('h-rib', () => { const q = K.extrude([[0, 0], [.55, 0], [.62, .5], [.42, 1.5], [.4, 4.6], [.75, 5.6], [2.2, 6.9], [2.2, 7.2], [0, 7.2]], .34, .035); q.rotateY(-Math.PI / 2); return q; }), M.shell(0x9aa7b5), 0, 0, 0);
      for (const e of [-.1, .1]) rib(K.once('h-rl', () => K.box(.022, 3.0, .02)), M.cyan(1.2), e, 3.05, .43, true);
    }
    if (!o.bare) for (const [an, ry] of [[-68, 0], [66, 1], [80, 0]]) { const a = K.rad(an), c = Math.cos(a), s = Math.sin(a), rr = R - 1.5; // equipment racks
      const at = (geo, mat, x, yy, z, ns) => b.add(geo, mat, [s * (rr - z) + c * x, yy, -c * (rr - z) + s * x], [0, -a, 0], [1, 1, 1], ns);
      for (const q of [-.55, .55]) { at(K.once('r-b', () => K.rbox(1, 2.1, .7, .05, 1)), M.black(), q, 1.1, 0); for (let j = 0; j < 8; j++) { at(K.once('r-u', () => K.rbox(.86, .19, .05, .015, 1)), M.frame(0x3b4757), q, .36 + j * .23, .36); at(K.once('r-l', () => K.box(.16, .016, .01)), j % 3 ? M.cyan(1.4) : M.gold(1.3), q + (j % 2 ? .2 : -.24), .36 + j * .23, .392, true); } } }
    b.build(g);
    const sky = new T.Mesh(K.once('h-sky', () => new T.CylinderGeometry(R + 9, R + 9, 15, 48, 1, true, Math.PI - 1.25, 2.5)), K.once('h-skym', () => new T.MeshBasicMaterial({ map: city(), side: T.BackSide }))); sky.position.y = 5.3; sky.material.color.setScalar(.62); g.add(sky);
    const ce = K.mesh(new T.CircleGeometry(R, 72).rotateX(Math.PI / 2), M.black(), [0, H - .02, 0], null, false); ce.receiveShadow = false; g.add(ce);
    for (const [r0, r1, m] of [[3.6, 3.9, M.white(2.2)], [7.2, 7.36, M.cyan(1.5)], [9.6, 9.9, M.white(1.7)]]) g.add(K.mesh(new T.RingGeometry(r0, r1, 96).rotateX(Math.PI / 2), m, [0, H - .06, 0], null, false));
    const f = K.mesh(K.once('h-floor', () => new T.CircleGeometry(R, 96).rotateX(-Math.PI / 2)), K.once('h-floorm' + !!o.dull, () => { const m = new T.MeshStandardMaterial({ map: K.once('h-tiles', tiles), roughness: .32, metalness: .3, envMapIntensity: .35 }); return o.dull ? m : E.polished(m, .62); }), null, null, false); g.add(f);
    const ring = K.mesh(new T.RingGeometry(5.0, 5.03, 128).rotateX(-Math.PI / 2), M.cyan(1.1), [0, .004, 0], null, false), ring2 = K.mesh(new T.RingGeometry(9.78, 9.83, 128).rotateX(-Math.PI / 2), M.gold(.9), [0, .004, 0], null, false); g.add(ring, ring2);
    sim.mirror = { y, hide: [f, ring, ring2] }; return g;
  };
  /* Work bench: top surface at y = 0, polished. */
  LAB.bench = (sim, L, D, z = 0) => {
    const b = new K.Batch(), g = new T.Group(), h = .9; sim.root.add(g);
    b.add(K.rbox(L, .05, D, .02), M.shell(0x55647a), [0, -.031, z]).add(K.rbox(L - .06, .05, D - .06, .015), M.black(), [0, -.075, z]).add(K.box(L - .1, .012, .006), M.cyan(1.8), [0, -.06, z + D / 2 + .001], [0, 0, 0], [1, 1, 1], true);
    for (const s of [-1, 1]) b.add(K.rbox(.12, h - .14, D * .72, .03), M.shell(0x8d9aa8), [s * (L / 2 - .2), -.1 - (h - .14) / 2, z]).add(K.rbox(.2, .05, D * .9, .02), M.black(), [s * (L / 2 - .2), -h + .03, z]).add(K.box(.006, h - .3, .02), M.cyan(1.2), [s * (L / 2 - .2) - s * .063, -.5, z + D * .3], [0, 0, 0], [1, 1, 1], true);
    b.add(K.rbox(L - .5, .3, .05, .02), M.frame(), [0, -.4, z - D * .25]); b.build(g);
    const top = K.mesh(new T.PlaneGeometry(L - .03, D - .03).rotateX(-Math.PI / 2), E.polished(new T.MeshStandardMaterial({ color: 0x1b2531, roughness: .3, metalness: .25, envMapIntensity: .5, map: K.once('bt', () => K.canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#dfe6ee'; c.fillRect(0, 0, w, h); K.noise(c, w, h, 9000, 4, .07); c.strokeStyle = 'rgba(40,60,80,.35)'; c.lineWidth = 2; for (let x = 0; x <= w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } })) }), .5), [0, -.005, z], null, false); g.add(top);
    const hall = LAB.hall(sim, { y: -h, dull: true }); sim.mirror = { y: -.005, hide: [g, ...hall.children.slice(-3)] }; return g;
  };
  /* Magnetic-levitation guideway along x, flush with the floor */
  LAB.guideway = (b, L, w = .9) => {
    b.add(K.rbox(L, .05, w + .34, .02, 1), M.frame(0x3a4656), [0, .012, 0]).add(K.rbox(L - .06, .02, w - .26, .008, 1), M.black(), [0, .04, 0]);
    for (const s of [-1, 1]) { b.add(K.rbox(L, .06, .1, .015, 1), M.shell(0xb7c2cc), [0, .065, s * w / 2]).add(K.box(L - .04, .012, .018), M.cyan(1.7), [0, .099, s * w / 2], [0, 0, 0], [1, 1, 1], true); }
    const n = Math.floor(L / .2); for (let i = 0; i < n; i++) for (const s of [-1, 1]) b.add(K.once('gw-c', () => K.rbox(.11, .022, .07, .008, 1)), M.copper(), [(i - (n - 1) / 2) * .2, .045, s * (w / 2 - .12)]);
  };
})();

/* ===== models/machines ===== */
/* Technician in a powered suit, cargo pod, robot arm, ram, winch and magnets. */
(function () {
  const K = LAB.kit, S = LAB.sdf, M = K.mat, T = THREE;
  const VX = new T.Vector3(), VY = new T.Vector3(), VZ = new T.Vector3(), MX = new T.Matrix4(), D = new T.Vector3();

  LAB.technician = () => {
    const P = LAB.person({ skin: 0xb98460, hair: 0x1a1310, top: 0x2b3440, bottom: 0x2b3440, shoes: 0xd9e1e8 }), white = M.shell(0xe2e8ee), dark = M.black(), acc = M.paint(0xff9d1e);
    const add = (p, g, m, pos, rot, sc) => { const q = K.mesh(g, m, pos, rot); if (sc) q.scale.set(...sc); p.add(q); return q; };
    // helmet
    P.head.children.forEach(o => { o.visible = false; });
    add(P.head, K.once('s-helm', () => S.mesh((x, y, z) => { let d = S.ell(x, y, z, -.004, .118, 0, .142, .152, .126); d = S.smin(d, S.ell(x, y, Math.abs(z), -.01, .1, .118, .045, .05, .022), .02); d = S.smax(d, -S.ell(x, y, z, .125, .115, 0, .1, .082, .108), .012); return S.smax(d, -(y + .02), .02); }, [-.17, -.05, -.17], [.17, .3, .17], .0085)), white);
    add(P.head, K.once('s-visor', () => S.mesh((x, y, z) => S.smax(S.ell(x, y, z, -.002, .117, 0, .136, .146, .121), S.ell(x, y, z, .125, .115, 0, .106, .088, .114), .01), [0, 0, -.14], [.16, .24, .14], .008)), K.once('m-visor', () => new T.MeshPhysicalMaterial({ color: 0x1a2c3d, metalness: .85, roughness: .08, clearcoat: 1, envMapIntensity: 1.7 })));
    for (const s of [-1, 1]) add(P.head, K.cyl(.02, .02, .012, 20), M.cyan(1.6), [-.01, .1, s * .14], [Math.PI / 2, 0, 0]);
    add(P.head, new T.TorusGeometry(.082, .018, 12, 32), dark, [-.008, -.045, 0], [Math.PI / 2, 0, 0]);
    // chest shell, unit and power pack
    add(P.chest, K.once('s-chest', () => S.mesh((x, y, z) => { const t = S.smin(S.ell(x, y, z, 0, .35, 0, .14, .195, .19), S.ell(x, y, z, .01, .2, 0, .12, .14, .16), .06); return S.smax(S.smax(t, .15 - y, .02), -S.cap(x, y, Math.abs(z), [0, .47, .15], [0, .4, .3], .075, .075), .015); }, [-.17, .1, -.22], [.18, .58, .22], .0125)), white);
    add(P.chest, K.rbox(.03, .1, .16, .012), dark, [.138, .33, 0]); add(P.chest, K.box(.006, .012, .11), M.cyan(1.8), [.156, .352, 0]); add(P.chest, K.box(.006, .012, .06), M.gold(), [.156, .318, -.02]);
    add(P.chest, K.once('s-pack', () => S.mesh((x, y, z) => S.smin(S.box(x, y, z, -.19, .33, 0, .07, .19, .15, .05), S.cap(x, y, Math.abs(z), [-.235, .2, .08], [-.235, .44, .08], .04), .02), [-.31, .1, -.19], [-.1, .56, .19], .0125)), white);
    add(P.chest, K.box(.01, .2, .02), M.cyan(1.6), [-.264, .33, 0]); add(P.chest, K.rbox(.05, .06, .3, .02), acc, [-.2, .13, 0]);
    add(P.body, K.once('s-belt', () => S.mesh((x, y, z) => S.smax(S.ell(x, y, z, 0, .05, 0, .135, .16, .172), Math.abs(y - .06) - .03, .01), [-.16, 0, -.2], [.16, .12, .2], .011)), acc);
    const fist = K.once('s-fist', () => S.mesh((x, y, z) => { let d = S.box(x, y, z, 0, -.045, 0, .034, .036, .042, .016); for (let i = 0; i < 4; i++) { const q = -.031 + i * .0205; d = S.smin(d, S.cap(x, y, z, [.03, -.07, q], [-.012, -.098, q], .0115), .006); d = S.smin(d, S.cap(x, y, z, [.034, -.04, q], [.03, -.07, q], .012), .006); } return S.smin(d, S.cap(x, y, z, [0, .03, 0], [0, -.02, 0], .034, .032), .02); }, [-.06, -.13, -.07], [.07, .08, .07], .0065));
    for (const a of P.arms) {
      a.ha.children[0].visible = false; add(a.ha, fist, dark);
      add(a.up, K.once('s-sh', () => S.mesh((x, y, z) => S.smax(S.ell(x, y, z, 0, .0, 0, .088, .092, .082), -y - .055, .015), [-.11, -.08, -.1], [.11, .11, .1], .009)), white, [0, .008, a.s * .012]);
      add(a.up, K.once('s-ua', () => S.mesh((x, y, z) => S.cap(x, y, z, [0, -.11, 0], [0, -.19, 0], .064, .056), [-.08, -.27, -.08], [.08, -.03, .08], .0095)), white);
      add(a.fo, K.once('s-fa', () => S.mesh((x, y, z) => S.smax(S.cap(x, y, z, [0, -.05, 0], [0, -.2, 0], .058, .045), Math.abs(y + .12) - .09, .012), [-.075, -.23, -.075], [.075, -.01, .075], .0085)), white); add(a.fo, new T.TorusGeometry(.0475, .006, 8, 28), M.cyan(1.4), [0, -.19, 0], [Math.PI / 2, 0, 0]);
    }
    for (const L of P.legs) {
      add(L.th, K.once('s-th', () => S.mesh((x, y, z) => S.smax(S.smin(S.cap(x, y, z, [.004, -.1, 0], [.002, -.3, 0], .091, .074), S.ell(x, y, z, .01, -.16, 0, .09, .16, .086), .03), Math.abs(y + .2) - .13, .015), [-.12, -.36, -.12], [.13, -.04, .12], .0115)), white);
      add(L.sh, K.once('s-sn', () => S.mesh((x, y, z) => S.smax(S.smin(S.cap(x, y, z, [0, -.08, 0], [0, -.34, 0], .07, .06), S.ell(x, y, z, -.015, -.15, 0, .07, .13, .066), .03), Math.abs(y + .21) - .14, .015), [-.1, -.38, -.09], [.1, -.04, .09], .0105)), white);
      add(L.sh, K.once('s-kn', () => S.mesh((x, y, z) => S.smax(S.ell(x, y, z, .015, 0, 0, .075, .078, .07), -x - .0, .012), [-.03, -.1, -.09], [.11, .1, .09], .0085)), acc);
      add(L.ft, K.once('s-bt', () => S.mesh((x, y, z) => S.smax(S.smin(S.cap(x, y, z, [-.03, -.04, 0], [.12, -.05, 0], .056, .046), S.cap(x, y, z, [-.02, -.03, 0], [-.01, .05, 0], .056, .058), .04), -(y + .078), .01), [-.11, -.1, -.08], [.19, .13, .08], .0095)), dark);
    }
    /* Two-link arm: puts the palm of arm i on a point in world space */
    P.reach = (i, p) => {
      const a = P.arms[i], A = .275, B = .28; D.copy(p); P.chest.worldToLocal(D).sub(a.up.position); const L = Math.min(D.length(), A + B - .004); D.normalize();
      const al = Math.acos(K.clamp((A * A + L * L - B * B) / (2 * A * L), -1, 1)), el = Math.acos(K.clamp((A * A + B * B - L * L) / (2 * A * B), -1, 1));
      VZ.set(0, -a.s * .35, 1).addScaledVector(D, -VZ.dot(D)); VZ.normalize(); VY.copy(D).applyAxisAngle(VZ, -al).negate(); VX.crossVectors(VY, VZ).normalize(); MX.makeBasis(VX, VY, VZ); a.up.quaternion.setFromRotationMatrix(MX); a.fo.rotation.set(0, 0, Math.PI - el); a.ha.rotation.set(0, 0, .1);
    };
    return P;
  };

  /* Cargo pod that floats above the guideway. Origin: guideway level, centre of the pod. 1.2 m long. */
  const label = (txt, col) => K.once('podtx' + txt, () => new T.MeshPhysicalMaterial({ map: K.canvasTex(1024, 640, (g, w, h) => {
    g.fillStyle = '#d5dde5'; g.fillRect(0, 0, w, h); g.fillStyle = col; g.fillRect(0, h * .74, w, h * .1); g.fillStyle = '#26313e'; g.fillRect(0, h * .87, w, h * .13);
    for (let x = -40; x < w * .24; x += 52) { g.fillStyle = '#ffb52e'; g.beginPath(); g.moveTo(x, h); g.lineTo(x + 26, h); g.lineTo(x + 60, h * .87); g.lineTo(x + 34, h * .87); g.fill(); }
    g.strokeStyle = 'rgba(40,55,70,.5)'; g.lineWidth = 3; g.strokeRect(18, 18, w - 36, h * .68); g.fillStyle = '#26313e'; g.font = '800 92px system-ui,sans-serif'; g.fillText(txt, 48, 122); g.font = '600 30px system-ui,sans-serif'; g.fillText('MAGLEV CARGO', 52, 166); K.noise(g, w, h, 5000, 9, .04);
  }), metalness: .1, roughness: .36, clearcoat: .7, clearcoatRoughness: .2 }));
  LAB.pod = (txt = '60 kg', o = {}) => {
    const g = new T.Group(), b = new K.Batch(), W = .84, w = M.shell(0xd9e1e8), d = M.frame(0x27313d);
    b.add(K.rbox(1.2, .16, .98, .05), M.black(), [0, .24, 0]).add(K.rbox(1.0, .05, .9, .02), M.steel(), [0, .155, 0]).add(K.box(1.0, .014, .012), M.cyan(2), [0, .2, .492], [0, 0, 0], [1, 1, 1], true);
    for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(K.rbox(.26, .07, .16, .025), M.copper(), [s * .38, .15, e * .43]);
    b.add(K.rbox(1.1, .72, W, .07, 3), w, [0, .7, 0]);
    for (const s of [-1, 1]) for (const e of [-1, 1]) { b.add(K.rbox(.11, .78, .11, .03), d, [s * .52, .7, e * (W / 2 - .03)]); b.add(K.rbox(.15, .09, .15, .025), M.paint(0xff9d1e), [s * .52, 1.06, e * (W / 2 - .03)]); b.add(K.rbox(.15, .07, .15, .025), M.paint(0xff9d1e), [s * .52, .36, e * (W / 2 - .03)]); }
    for (const e of [-1, 1]) { b.add(K.rbox(.94, .07, .06, .02), d, [0, 1.07, e * (W / 2 - .02)]); b.add(new T.PlaneGeometry(.92, .6), label(txt, o.col || '#1f74d6'), [0, .7, e * (W / 2 + .002)], [0, e < 0 ? Math.PI : 0, 0]); }
    b.add(K.rbox(.8, .05, .56, .02), M.shell(0xaab6c2), [0, 1.075, 0]).add(K.rbox(.3, .03, .3, .012), d, [0, 1.105, 0]).add(new T.TorusGeometry(.09, .008, 10, 40), M.cyan(1.8), [0, 1.122, 0], [Math.PI / 2, 0, 0], [1, 1, 1], true);
    if (!o.magnet) for (const s of [-1, 1]) { b.add(K.tube([[0, 0, -.27], [s * .17, 0, -.25], [s * .2, 0, -.2], [s * .2, 0, .2], [s * .17, 0, .25], [0, 0, .27]], .017, 60, 12, false, .3), M.chrome(), [s * .55, .98, 0]); for (const z of [-.27, .27]) b.add(K.rbox(.03, .08, .07, .012), d, [s * .555, .98, z]); }
    b.build(g); const sc = K.screen(.5, .25, 512); sc.position.set(.17, .83, W / 2 + .012); g.add(sc); g.screen = sc; g.add(K.mesh(K.rbox(.54, .29, .016, .02), M.black(), [.17, .83, W / 2 + .001])); return g;
  };

  /* Bar magnet or electromagnet face along x: coils in a housing with coloured pole ring. */
  const N_ = 0xe0263f, S_ = 0x1f6fe0;
  K.POLE = p => K.once('pole' + p, () => new T.MeshPhysicalMaterial({ color: p > 0 ? N_ : S_, metalness: .3, roughness: .3, clearcoat: 1, clearcoatRoughness: .1 }));
  /* letter plate */
  K.letter = (t, h, css = '#ffffff', bg) => K.once('lt' + t + css + bg, () => new T.MeshBasicMaterial({ transparent: !bg, depthWrite: !!bg, map: K.canvasTex(128, 128, (g, w) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, w); } g.fillStyle = css; g.font = '800 104px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, w / 2 + 8); }) }));

  /* Industrial robot arm. pose(x, y): tool flange position in front of the base (metres); the tool stays level and points to +x. */
  LAB.robot = () => {
    const g = new T.Group(), w = M.shell(0xe4e9ee), d = M.black(), a = M.paint(0xff9d1e), L1 = .62, L2 = .56, SH = .56, zc = (r, h, m, p, z = 0) => p.add(K.mesh(K.zcyl(r, r, h, 36), m, [0, 0, z]));
    const base = new K.Batch(), gb = new T.Group(); g.add(gb);
    base.add(K.lathe([[0, 0], [.27, 0], [.27, .05], [.22, .08], [.2, .2], [.18, .24], [0, .24]], 48), d).add(new T.TorusGeometry(.215, .008, 8, 60), M.cyan(1.8), [0, .1, 0], [Math.PI / 2, 0, 0], [1, 1, 1], true);
    base.add(K.once('rb-tur', () => S.mesh((x, y, z) => { let q = S.smin(S.cap(x, y, z, [0, .24, 0], [0, .34, 0], .17, .15), S.cap(x, y, Math.abs(z), [0, .36, .12], [0, SH, .15], .085, .1), .08); return S.smax(q, -S.box(x, y, z, 0, .62, 0, .3, .2, .088, .01), .012); }, [-.24, .1, -.28], [.24, .72, .28], .016)), w).build(gb);
    const link = (L, r0, r1, key) => K.once(key, () => S.mesh((x, y, z) => { let q = S.smin(S.cap(x, y, z * 1.0, [0, 0, 0], [0, L, 0], r0, r1), S.box(x, y, z, 0, L / 2, 0, r1 * .9, L / 2, r1 * .8, .04), .04); const waist = S.box(x, y, Math.abs(z), 0, L / 2, r1 * 1.15, r1 * .45, L * .28, .035, .02); return S.smax(q, -waist, .02); }, [-r0 - .04, -r0 - .04, -r0 - .04], [r0 + .04, L + r1 + .04, r0 + .04], .0125));
    const up = new T.Group(), fo = new T.Group(), wr = new T.Group(); up.position.y = SH; fo.position.y = L1; wr.position.y = L2; g.add(up); up.add(fo); fo.add(wr);
    up.add(K.mesh(link(L1, .1, .085, 'rb-l1'), w)); zc(.082, .5, d, up); for (const s of [-1, 1]) { up.add(K.mesh(K.zcyl(.06, .06, .02, 32), a, [0, 0, s * .256])); up.add(K.mesh(new T.TorusGeometry(.072, .005, 8, 40), M.cyan(1.5), [0, 0, s * .252], null, false)); }
    up.add(K.mesh(K.tube([[-.1, .05, .06], [-.15, .25, .05], [-.13, .5, .05], [-.05, .66, .04]], .016, 30, 10), d));
    const el = new T.Group(); el.position.z = 0; fo.add(el); fo.add(K.mesh(link(L2, .092, .062, 'rb-l2'), w)); zc(.075, .24, a, fo); zc(.05, .27, d, fo);
    zc(.052, .16, d, wr); zc(.034, .18, a, wr); const tool = new T.Group(); wr.add(tool); tool.add(K.mesh(K.xlathe([[0, 0], [.05, 0], [.055, .02], [.055, .1], [.07, .11], [.07, .14], [0, .14]], 36), M.steel()));
    g.tool = new T.Group(); g.tool.position.x = .14; tool.add(g.tool);
    g.pose = (x, y) => { x -= .14; y -= SH; const d2 = Math.min(Math.hypot(x, y), L1 + L2 - .003), th = Math.atan2(y, x), al = Math.acos(K.clamp((L1 * L1 + d2 * d2 - L2 * L2) / (2 * L1 * d2), -1, 1)), e = Math.acos(K.clamp((L1 * L1 + L2 * L2 - d2 * d2) / (2 * L1 * L2), -1, 1)); const r1 = th + al - Math.PI / 2, r2 = -(Math.PI - e); up.rotation.z = r1; fo.rotation.z = r2; tool.rotation.z = -(r1 + r2); };
    return g;
  };
  /* Tools for the robot flange. The contact face is at x = 0, the body reaches back along −x. */
  LAB.palm = () => { const g = new T.Group(), b = new K.Batch(); b.add(K.rbox(.05, .3, .42, .02), M.black(), [-.025, 0, 0]).add(K.rbox(.02, .26, .38, .01), M.rubber(), [-.004, 0, 0]).add(K.rbox(.06, .12, .16, .02), M.shell(), [-.07, 0, 0]).add(K.cyl(.045, .045, .06, 28), M.steel(), [-.11, 0, 0], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) b.add(K.rbox(.1, .05, .035, .012), M.paint(0xff9d1e), [.02, 0, s * .215]).add(K.rbox(.03, .05, .05, .012), M.paint(0xff9d1e), [.065, 0, s * .2]); return b.build(g); };
  LAB.coil = r => { // electromagnet; setPole(+1 north, −1 south)
    const g = new T.Group(), b = new K.Batch(), L = r * 1.7; b.add(K.cyl(r * .5, r * .5, L, 36), M.steel(), [-L / 2, 0, 0], [0, 0, Math.PI / 2]).add(K.cyl(r, r, r * .22, 48), M.black(), [-L + r * .11, 0, 0], [0, 0, Math.PI / 2]); for (let i = 0; i < 9; i++) b.add(new T.TorusGeometry(r * .78, r * .075, 10, 44), M.copper(), [-L + r * .34 + i * r * .125, 0, 0], [0, Math.PI / 2, 0]); b.build(g);
    const f = K.mesh(K.cyl(r, r, r * .22, 48), K.POLE(1), [-r * .11, 0, 0], [0, 0, Math.PI / 2]); g.add(f); const pl = [-1, 1].map(s => { const m = K.mesh(new T.PlaneGeometry(r * .9, r * .9), K.letter('N'), [s * .002 + (s > 0 ? 0 : 0), 0, 0], [0, Math.PI / 2, 0], false); m.receiveShadow = false; return m; }); g.add(pl[1]);
    g.setPole = p => { f.material = K.POLE(p); pl.forEach(m => { m.material = K.letter(p > 0 ? 'N' : 'S'); }); }; return g;
  };
  /* Permanent magnet: cylinder on the x axis centred at 0, pole p on its +x end */
  LAB.magnet = (R, L, p, ltr = true) => { const g = new T.Group(); for (const s of [-1, 1]) { const m = K.mesh(K.cyl(R, R, L / 2 - R * .01, 56), K.POLE(s * p), [s * L / 4, 0, 0], [0, 0, Math.PI / 2]); g.add(m); if (ltr) g.add(K.mesh(new T.PlaneGeometry(L * .4, L * .4), K.letter(s * p > 0 ? 'N' : 'S'), [s * L / 4, 0, R + .0006], null, false)); } return g; };
})();

/* ===== core/magnetism ===== */
/* Force between two equal coaxial cylinder magnets, each uniformly magnetised: every end face acts as a sheet of poles.
   Sheet to sheet: f(x) = (π Br² R² / μ0) ∫ J1(k)² e^(−kx/R) dk/k. Pair: F(gap) = f(gap) + f(gap + 2L) − 2 f(gap + L). */
(function () {
  const K = LAB.kit, MU = 4e-7 * Math.PI, dk = .08, J = [];
  for (let i = 0; i < 700; i++) { const x = (i + .5) * dk; let s = 0; const n = 120; for (let j = 0; j < n; j++) { const t = (j + .5) * Math.PI / n; s += Math.cos(t - x * Math.sin(t)); } J.push([x, (s / n) ** 2 / x * dk]); }
  const sheet = u => J.reduce((s, q) => s + q[1] * Math.exp(-q[0] * u), 0);
  LAB.magnetForce = (R, L, Br) => { const c = Math.PI * Br * Br * R * R / MU, h = .001, n = 700, T = new Float64Array(n + 1); for (let i = 0; i <= n; i++) { const g = i * h; T[i] = c * (sheet(g / R) + sheet((g + 2 * L) / R) - 2 * sheet((g + L) / R)); } return g => { const q = K.clamp(g / h, 0, n - 1e-6), i = q | 0; return T[i] + (T[i + 1] - T[i]) * (q - i); }; };
})();

/* ===== tabs/1-push-or-pull ===== */
/* Tab 1: a technician pushes or pulls a floating pod. The magnetic guideway slows the pod with a force c·v (eddy currents). */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, X = 2.4, C = 100, m = 60, TAU = m / C;
  LAB.tabs.push({
    nav: 'Push or pull', title: 'What is a force?', startLabel: 'Apply force',
    explain: 'A force is a push or a pull that one object exerts on another. A push acts away from whatever applies it. A pull acts towards it.',
    params: [
      { key: 'act', type: 'choice', label: 'The technician will', def: 1, physical: true, options: [{ v: 1, label: 'Push' }, { v: 0, label: 'Pull' }] },
      { key: 'side', type: 'choice', label: 'The technician stands on the', def: 1, physical: true, options: [{ v: 1, label: 'Left' }, { v: -1, label: 'Right' }] },
      { key: 'F', type: 'range', label: 'Size of the force', min: 40, max: 120, step: 10, dec: 0, unit: 'N', def: 80, physical: true }
    ],
    reads: [{ k: 'f', label: 'Force on the pod' }, { k: 'd', label: 'Direction of the force' }, { k: 'r', label: 'Compared with the technician' }, { k: 'v', label: 'Speed of the pod' }],
    steps: ['Choose push or pull, then press Apply force.', 'Compare the arrow with the place where the technician stands.', 'Move the technician to the other side and try again.', 'Make a push and a pull that both act to the right.'],
    remember: ['A force is a push or a pull. Its SI unit is the newton (N).', 'Push: away from the one who applies it. Pull: towards the one who applies it.', 'A force needs two objects: one that applies it and one that it acts on.'],
    auto: [
      { set: { act: 1, side: 1, F: 80 }, say: 'Push: the force acts away from the technician.' }, { set: { act: 0, side: 1, F: 80 }, say: 'Pull: the force acts towards the technician.' },
      { set: { act: 1, side: -1, F: 110 }, say: 'A push from the right acts to the left.' }, { set: { act: 0, side: -1, F: 110 }, say: 'A pull from the right acts to the right.' }
    ],
    note: 'Simplified: the guideway’s magnetic drag is taken as 100 N for each m/s.',
    build() {
      const { scene, root } = LAB.engine.stage(9), s0 = { root }, b = new K.Batch(), pod = LAB.pod('60 kg'), P = LAB.technician(), ar = K.force(.045), h1 = new T.Vector3(), h2 = new T.Vector3();
      LAB.hall(s0); LAB.guideway(b, 7.4); for (const s of [-1, 1]) b.add(K.rbox(.14, .34, 1.1, .04), M.shell(0xb7c2cc), [s * 3.72, .17, 0]).add(K.box(.01, .03, .8), M.gold(), [s * 3.645, .24, 0], [0, 0, 0], [1, 1, 1], true);
      const g = new T.Group(); b.build(g); root.add(g, pod, P.g, ar); P.stance = .75;
      const s = LAB.timed({
        scene, root, mirror: s0.mirror, cam: { target: [0, .84, 0], dir: [.14, .17, 1], w: 5.9, h: 2.6, wNarrow: 4.9, min: .45, max: 1.3, floor: .5 }, tmax: 5, px: 0,
        dir: () => (s.P.act ? 1 : -1) * s.P.side, T1: () => C * X / s.P.F, on: () => s.t > 0 && s.t < s.T1(),
        trav(t) { const V = s.P.F / C, a = Math.min(t, s.T1()), v1 = V * (1 - Math.exp(-a / TAU)), x1 = V * (a - TAU * (1 - Math.exp(-a / TAU))); return t <= s.T1() ? { x: x1, v: v1 } : { x: x1 + v1 * TAU * (1 - Math.exp(-(t - a) / TAU)), v: v1 * Math.exp(-(t - a) / TAU) }; },
        x: () => s.dir() * (s.trav(s.t).x - X / 2),
        reset() { s.tmax = s.T1() + 5 * TAU; s.restart(); s.px = s.x(); P.phase = .12; },
        sync() {
          const x = s.x(), q = s.P.side, v = s.done ? 0 : s.trav(s.t).v, f = s.on(), px = x - q * (s.P.act ? 1.2 : 1.03); pod.position.set(x, Math.sin(s.t * 2.2) * .004, 0);
          P.g.position.set(px, .05, 0); P.g.rotation.y = q > 0 ? 0 : Math.PI; P.walk((x - s.px) * q, v); s.px = x; P.chest.rotation.y = 0; P.chest.rotation.z = s.P.act ? -.3 : .04; P.head.rotation.z = s.P.act ? .2 : 0; P.g.updateMatrixWorld(true);
          h1.set(x - q * .75, .98 + pod.position.y, -.17 * q); h2.set(x - q * .75, .98 + pod.position.y, .17 * q); P.reach(0, h2); P.reach(1, h1);
          ar.put([x, 1.36, 0], s.dir() > 0 ? 0 : Math.PI, f || !s.t ? s.P.F / 100 * (f ? 1 : 0) : 0, s.P.act);
          K.say(pod.screen, 'FORCE', f ? s.P.F + ' N' : '0 N', f ? (s.P.act ? '#ff6b86' : '#6db8ff') : '#7fe3ff');
        },
        clock: () => s.done ? 'the pod has stopped' : !s.t ? 'ready' : s.on() ? 't = ' + F(s.t) + ' s' : 'the force has ended',
        read() {
          const a = s.P.act, r = s.dir() > 0, f = s.on(), w = a ? 'Push' : 'Pull';
          return { r: { f: f ? `${w}, ${s.P.F} N` : '0 N', d: r ? 'right →' : '← left', r: a ? 'away from the technician' : 'towards the technician', v: F(s.done ? 0 : s.trav(s.t).v, 2) + ' m/s' }, verdict: ['equation', `${w} of ${s.P.F} N to the ${r ? 'right' : 'left'}`, `The technician applies the force. The pod is the object it acts on. The technician stands on the ${s.P.side > 0 ? 'left' : 'right'}, so a ${w.toLowerCase()} acts to the ${r ? 'right' : 'left'}.`] };
        }
      });
      s.labels = [{ cls: 'amber', text: () => s.on() && s.P.act ? `Push ${s.P.F} N` : '', at: v => v.set(s.x() + s.dir() * s.P.F / 200, 1.4, 0), pr: 5 }, { cls: 'cyan', text: () => s.on() && !s.P.act ? `Pull ${s.P.F} N` : '', at: v => v.set(s.x() + s.dir() * s.P.F / 200, 1.4, 0), pr: 5 }, { text: 'Technician', at: v => v.set(P.g.position.x, 1.82, 0), lift: 8, pr: 2 }, { text: () => s.on() ? '' : 'Cargo pod', at: v => v.set(s.x(), 1.14, 0), lift: 14, pr: 1 }];
      return s;
    }
  });
})();

/* ===== tabs/2-size-and-direction ===== */
/* Tab 2: a ram on a ring rail pushes or pulls a sensor ball on a flexible column. The column bends by F ÷ k. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, KS = 800, HB = 1.12, RR = 1.62, RB = .13, SC = .0095, Y0 = .3, DIM = K.TAU;
  const WORD = ['right', 'back and right', 'back', 'back and left', 'left', 'front and left', 'front', 'front and right'];
  const wrap = a => { a = (a + Math.PI) % DIM; return (a < 0 ? a + DIM : a) - Math.PI; };
  LAB.tabs.push({
    nav: 'Size and direction', title: 'Every force has a size and a direction', noVeil: true, startLabel: 'Apply force', hold: 1.6,
    explain: 'To describe a force fully, give its size in newtons and its direction. An arrow shows both: its length is the size and its head is the direction.',
    params: [
      { key: 'act', type: 'choice', label: 'The ram will', def: 1, options: [{ v: 1, label: 'Push' }, { v: 0, label: 'Pull' }] },
      { key: 'a', type: 'range', label: 'Direction of the force', min: 0, max: 345, step: 15, dec: 0, unit: '°', def: 0, fmt: v => v + '°' },
      { key: 'F', type: 'range', label: 'Size of the force', min: 0, max: 100, step: 10, dec: 0, unit: 'N', def: 60 }
    ],
    reads: [{ k: 'f', label: 'Size of the force' }, { k: 'd', label: 'Direction' }, { k: 'b', label: 'The column bends by' }, { k: 'w', label: 'Position of the ram' }],
    steps: ['Set the size to 50 N, then to 100 N. The arrow becomes twice as long.', 'Turn the direction slider and watch the ram ride round the ring.', 'Switch between push and pull. The ram changes sides, but the arrow stays the same.', 'Zoom in to see the column bend the way the force acts.'],
    remember: ['A force has a size and a direction.', 'On the arrow, the length shows the size and the head shows the direction.', 'A push from one side and an equal pull from the other side can act in the same direction.'],
    auto: [
      { set: { act: 1, a: 0, F: 60 }, say: 'A 60 N push to the right.' }, { set: { act: 1, a: 0, F: 100 }, say: 'More force: the arrow is longer.' }, { set: { act: 0, a: 0, F: 100 }, say: 'A pull from the other side, with the same arrow.' },
      { set: { act: 0, a: 45, F: 50 }, say: 'Half the size, in a new direction.' }, { set: { act: 1, a: 225, F: 80 }, say: 'A push to the front and left.' }
    ],
    note: 'Directions are seen from above. Column stiffness: 800 N for each metre.',
    build() {
      const { scene, root } = LAB.engine.stage(6), s0 = { root }, b = new K.Batch(), hall = LAB.hall(s0), g = new T.Group(); root.add(g);
      // round platform with the ring rail
      b.add(K.lathe([[0, 0], [2.16, 0], [2.2, .03], [2.2, .16], [2.12, .22], [2.0, .24], [0, .24]], 128), M.shell(0x3a4758)).add(new T.TorusGeometry(2.2, .012, 8, 160), M.cyan(1.8), [0, .1, 0], [Math.PI / 2, 0, 0], [1, 1, 1], true);
      for (const [r, m] of [[RR - .13, M.steel()], [RR + .13, M.steel()]]) b.add(new T.TorusGeometry(r, .028, 12, 160), m, [0, .275, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 48; i++) { const a = i * DIM / 48; b.add(K.rbox(.36, .02, .05, .006, 1), M.black(), [RR * Math.cos(a), .25, -RR * Math.sin(a)], [0, a, 0]); }
      b.add(K.lathe([[0, 0], [.24, 0], [.24, .04], [.17, .07], [.1, .08], [.075, .16], [0, .16]], 48), M.shell(0x7d8a99), [0, .24, 0]).add(new T.TorusGeometry(.2, .006, 8, 60), M.gold(), [0, .295, 0], [Math.PI / 2, 0, 0], [1, 1, 1], true); b.build(g);
      const dial = K.mesh(new T.RingGeometry(.3, 1.4, 128, 1).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ roughness: .4, metalness: .2, map: K.canvasTex(1024, 1024, (c, w) => {
        const o = w / 2, u = o / 1.4; c.fillStyle = '#141c26'; c.fillRect(0, 0, w, w); c.translate(o, o); c.strokeStyle = '#4bc8f5'; c.fillStyle = '#d6f1ff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        for (let i = 0; i < 72; i++) { const a = i * DIM / 72, big = i % 9 === 0, r1 = (i % 3 === 0 ? 1.2 : 1.27) * u; c.lineWidth = i % 3 === 0 ? 4 : 2; c.beginPath(); c.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); c.lineTo(Math.cos(a) * 1.33 * u, Math.sin(a) * 1.33 * u); c.stroke(); if (big) { c.font = '700 46px system-ui,sans-serif'; c.fillText(i * 5 + '°', Math.cos(a) * 1.04 * u, -Math.sin(a) * 1.04 * u); } }
        c.lineWidth = 2; c.globalAlpha = .35; for (const r of [.45, .8]) { c.beginPath(); c.arc(0, 0, r * u, 0, 7); c.stroke(); }
      }) }), [0, .245, 0], null, false); root.add(dial);
      // flexible column
      const N = 18, S = 16, cg = new T.CylinderGeometry(1, 1, 1, S, N, true), pos = cg.attributes.position, base = Float32Array.from(pos.array), col = K.mesh(cg, M.metal(0x9fb2c4, .25)); col.frustumCulled = false;
      const ball = new T.Group(); ball.add(K.mesh(new T.SphereGeometry(RB, 48, 32), M.shell(0xe6ebf0)), K.mesh(new T.TorusGeometry(RB + .002, .009, 10, 60), M.black(), null, [Math.PI / 2, 0, 0]), K.mesh(new T.TorusGeometry(RB * .72, .006, 8, 50), M.cyan(1.8), [0, RB * .72, 0], [Math.PI / 2, 0, 0], false)); root.add(col, ball);
      // ram: tip at x = 0, body along −x
      const ram = new T.Group(), body = new T.Group(), rod = K.mesh(K.cyl(.026, .026, 1, 24), M.chrome(), null, [0, 0, Math.PI / 2]), tip = new T.Group(), padP = new T.Group(), padG = new T.Group(), rb = new K.Batch(); root.add(ram); ram.add(body, rod, tip); tip.add(padP, padG);
      rb.add(K.rbox(.5, .1, .4, .04), M.black(), [-RR, .34, 0]); for (const x of [-.13, .13]) for (const z of [-.14, .14]) rb.add(K.cyl(.05, .05, .05, 24), M.steel(), [-RR + x, .305, z]);
      rb.add(K.once('ram-post', () => K.extrude([[-.2, 0], [.2, 0], [.12, .3], [.1, .62], [-.14, .62], [-.17, .3]], .2, .03)), M.shell(), [-RR, .38, 0]).add(K.box(.02, .36, .206), M.cyan(1.3), [-RR + .03, .68, 0], [0, 0, 0], [1, 1, 1], true);
      rb.add(K.cyl(.085, .085, .66, 40), M.shell(0xe4e9ee), [-RR, HB, 0], [0, 0, Math.PI / 2]).add(K.cyl(.098, .098, .06, 40), M.paint(0xff9d1e), [-RR + .33, HB, 0], [0, 0, Math.PI / 2]).add(K.cyl(.098, .098, .06, 40), M.black(), [-RR - .33, HB, 0], [0, 0, Math.PI / 2]).add(K.tube([[-RR - .3, HB - .08, .05], [-RR - .36, HB - .3, .09], [-RR - .2, .5, .12], [-RR - .1, .4, .12]], .014, 30, 10), M.black()).add(K.rbox(.3, .17, .03, .012), M.black(), [-RR, HB - .02, .098]).build(body);
      const sc = K.screen(.27, .14, 320); sc.position.set(-RR, HB - .02, .1145); body.add(sc); const sc2 = K.screen(.27, .14, 320); sc2.position.set(-RR, HB - .02, -.0995); sc2.rotation.y = Math.PI; body.add(sc2, K.mesh(K.rbox(.3, .17, .03, .012), M.black(), [-RR, HB - .02, -.0835]));
      padP.add(K.mesh(K.xlathe([[0, -.05], [.03, -.05], [.034, -.03], [.085, -.018], [.085, .0], [0, .012]], 40), M.rubber())); padG.add(K.mesh(new T.TorusGeometry(RB + .013, .013, 12, 60), M.paint(0xff9d1e), [RB, 0, 0], [Math.PI / 2, 0, 0]), K.mesh(K.xlathe([[0, -.06], [.034, -.06], [.034, -.02], [0, -.006]], 32), M.black()));
      // glass size rings: 25, 50, 75, 100 N
      const holo = new T.Group(); root.add(holo); holo.position.y = HB + .3; for (let i = 1; i < 5; i++) holo.add(K.mesh(new T.TorusGeometry(i * 25 * SC, i === 4 ? .005 : .003, 6, 120), M.cyan(i === 4 ? 1 : .5), null, [Math.PI / 2, 0, 0], false)); holo.add(K.mesh(new T.CircleGeometry(100 * SC, 90).rotateX(-Math.PI / 2), K.once('holo', () => new T.MeshBasicMaterial({ color: 0x2f9fd8, transparent: true, opacity: .09, depthWrite: false, side: T.DoubleSide })), null, null, false));
      const ar = K.force(.028); root.add(ar); const cur = { a: 0, F: 0, act: 1 };
      const s = LAB.timed({
        scene, root, mirror: s0.mirror, live: true, cur, tmax: 4.2, cam: { target: [0, .84, 0], dir: [.1, .42, 1], w: 4.5, h: 2.45, wNarrow: 3.9, min: .35, max: 1.7, floor: .3 },
        reset() { s.restart(); }, manual() { s.t = s.tmax; s.done = true; }, onParam() { s.t = s.tmax; s.done = true; }, want: () => s.done || s.t > .3 ? s.P.F : 0,
        ease(dt) {
          const A = K.rad(s.P.a), e = wrap(A - cur.a), swap = cur.act !== s.P.act, big = swap || Math.abs(e) > .6 && !s.turning || s.turning && Math.abs(e) > .004; let mv = false;
          if (swap && cur.F === 0) { // the ram rides to the other side
            cur.act = s.P.act; cur.off = (cur.off || 0) + Math.PI * (cur.act ? -1 : 1);
          }
          s.turning = Math.abs(cur.off || 0) > .004 || (big && Math.abs(e) > .004);
          if (swap || s.turning) { if (cur.F > 0) { cur.F = Math.max(0, cur.F - 260 * dt); return true; } }
          if (Math.abs(e) > 1e-4) { cur.a += Math.sign(e) * Math.min(Math.abs(e), 2.2 * dt); mv = true; }
          if (cur.off) { cur.off -= Math.sign(cur.off) * Math.min(Math.abs(cur.off), 2.6 * dt); mv = true; }
          if (!s.turning) { const f = s.want() - cur.F; if (Math.abs(f) > 1e-3) { cur.F += Math.sign(f) * Math.min(Math.abs(f), 110 * dt); mv = true; } }
          return mv;
        },
        snap() {},
        sync() {
          const d = cur.F / KS, ux = Math.cos(cur.a), uz = -Math.sin(cur.a), L = HB - Y0; for (let i = 0; i < pos.count; i++) { const y = base[3 * i + 1] + .5, w = d * (3 * y * y - y * y * y) / 2, r = K.lerp(.036, .022, y); pos.setXYZ(i, base[3 * i] * r + ux * w, Y0 + y * L, base[3 * i + 2] * r + uz * w); } pos.needsUpdate = true; cg.computeVertexNormals();
          ball.position.set(ux * d, HB, uz * d);
          const push = cur.act, h = cur.a + (cur.off || 0) + (push ? 0 : Math.PI); ram.rotation.y = h; // the ram faces +x in its own frame
          const free = s.turning ? .34 : 0, gap = s.gap = K.lerp(s.gap || 0, free, .25), tx = push ? -RB - .002 + d - gap : -2 * RB - .006 - d - gap + RB; tip.position.set(tx, HB, 0); padP.visible = !!push; padG.visible = !push; if (!push) tip.position.x = -RB - d - gap;
          const back = -RR + .3, e2 = tip.position.x - .04; rod.position.set((back + e2) / 2, HB, 0); rod.scale.y = e2 - back;
          ar.put([ux * d, HB + .3, uz * d], cur.a, cur.F * SC, push); K.say(sc, push ? 'PUSH' : 'PULL', F(cur.F, 0) + ' N', push ? '#ff6b86' : '#6db8ff'); K.say(sc2, push ? 'PUSH' : 'PULL', F(cur.F, 0) + ' N', push ? '#ff6b86' : '#6db8ff');
        },
        clock: () => s.turning ? 'the ram is moving round' : cur.F ? 'force applied' : 'no force',
        read() {
          const w = WORD[Math.round(s.P.a / 45) % 8], a = cur.act ? 'Push' : 'Pull', f = F(cur.F, 0) + ' N', o = WORD[Math.round(((s.P.a + 180) % 360) / 45) % 8];
          return { r: { f, d: s.P.a + '°, ' + w, b: F(cur.F / KS * 100, 1) + ' cm', w: cur.act ? o : w }, verdict: ['equation', cur.F ? `${a}: ${f} at ${s.P.a}°` : 'No force on the ball', cur.F ? `The ${a.toLowerCase()} acts towards the ${w}. ${cur.act ? 'The ram pushes from the opposite side.' : 'The ram pulls from the same side.'}` : 'With no push or pull from the ram, the column stands straight.'] };
        }
      });
      s.labels = [{ cls: 'amber', text: () => cur.act && cur.F > 1 ? `Push ${F(cur.F, 0)} N` : '', at: v => v.set(Math.cos(cur.a) * cur.F * SC, HB + .3, -Math.sin(cur.a) * cur.F * SC), pr: 5, lift: 14 }, { cls: 'cyan', text: () => !cur.act && cur.F > 1 ? `Pull ${F(cur.F, 0)} N` : '', at: v => v.set(Math.cos(cur.a) * cur.F * SC, HB + .3, -Math.sin(cur.a) * cur.F * SC), pr: 5, lift: 14 },
        { text: 'Sensor ball', at: v => v.set(ball.position.x + .34, HB - .1, ball.position.z), lift: -12, pr: 2 }, { text: 'Ram', at: v => { const h = ram.rotation.y; v.set(-RR * Math.cos(h), HB + .1, RR * Math.sin(h)); }, lift: 10, pr: 3 }, { text: 'Ring: 100 N', at: v => v.set(-100 * SC * .7, HB + .3, -100 * SC * .71), lift: 8, pr: 1 }];
      return s;
    }
  });
})();

/* ===== tabs/3-measure ===== */
/* Tab 3: a spring balance. Extension x = F ÷ k with k = 100 N/m, so 1 N stretches the spring by 1 cm. */
(function () {
  const K = LAB.kit, S = LAB.sdf, M = K.mat, T = THREE, F = LAB.fmt, KS = 100, G = 9.8, TOP = .6, REST = .06, DIM = K.TAU, HOOK = .125;
  const OBJ = { apple: { n: 'Apple', m: .15, h: .078 }, book: { n: 'Notebook', m: .35, h: .15 }, bottle: { n: 'Water bottle', m: .5, h: .2 }, ball: { n: 'Steel ball', m: .8, h: .058 } }, ORD = ['apple', 'book', 'bottle', 'ball'];
  /* Each model hangs from its top at y = 0. */
  const MAKE = {
    apple() { const g = new T.Group(); g.add(K.mesh(K.once('o-ap', () => S.mesh((x, y, z) => { const r = Math.hypot(x, z); let d = S.ell(x, y, z, 0, -.04, 0, .039, .036, .039); d = S.smin(d, S.ell(x, y, z, 0, -.032, 0, .041, .03, .041), .01); d = S.smax(d, -S.ell(x, y, z, 0, .004, 0, .014, .016, .014), .014); return S.smax(d, -S.ell(x, y, z, 0, -.083, 0, .01, .009, .01), .008); }, [-.05, -.085, -.05], [.05, .01, .05], .0035)), K.once('m-ap', () => new T.MeshPhysicalMaterial({ color: 0xb01822, roughness: .3, clearcoat: .7, clearcoatRoughness: .15 }))), K.mesh(K.tube([[0, -.014, 0], [.002, -.002, 0], [0, .003, 0]], .0016, 12, 8), M.bark())); return g; },
    book() { const g = new T.Group(); g.add(K.mesh(K.rbox(.105, .148, .004, .002), M.satin(0x14508f), [0, -.076, .009]), K.mesh(K.rbox(.105, .148, .004, .002), M.satin(0x14508f), [0, -.076, -.009]), K.mesh(K.box(.1, .143, .0145), M.satin(0xf1ecdf), [.001, -.076, 0]), K.mesh(K.box(.06, .03, .001), M.satin(0xf4f7fa), [.005, -.05, .0115])); for (let i = 0; i < 11; i++) g.add(K.mesh(K.once('o-ri', () => new T.TorusGeometry(.0115, .0013, 8, 24)), M.steel(), [-.05, -.013 - i * .0126, 0], [Math.PI / 2, 0, 0])); return g; },
    bottle() { const g = new T.Group(); g.add(K.mesh(K.lathe([[0, -.2], [.03, -.2], [.0325, -.196], [.0325, -.06], [.03, -.045], [.0145, -.026], [.0145, -.018]], 48), M.glass(0xbfeaff, .3)), K.mesh(K.lathe([[0, -.198], [.0305, -.198], [.0312, -.07], [0, -.07]], 48), K.once('m-wat', () => new T.MeshPhysicalMaterial({ color: 0x3fa9e0, roughness: .05, transparent: true, opacity: .62, clearcoat: 1 }))), K.mesh(K.cyl(.017, .017, .018, 32), M.paint(0x1f74d6), [0, -.01, 0]), K.mesh(new T.CylinderGeometry(.0329, .0329, .05, 48, 1, true), M.satin(0xeaf2f8), [0, -.125, 0])); return g; },
    ball() { const g = new T.Group(); g.add(K.mesh(new T.SphereGeometry(.029, 48, 32), M.chrome(), [0, -.03, 0]), K.mesh(new T.TorusGeometry(.006, .0014, 8, 24), M.steel(), [0, .003, 0])); return g; }
  };
  LAB.tabs.push({
    nav: 'Measure', title: 'Measure a pull', startLabel: 'Lower the platform',
    explain: 'A spring balance measures the size of a force. The harder its hook is pulled, the more its spring stretches. The scale shows the force in newtons (N).',
    params: [
      { key: 'mode', type: 'choice', label: 'What pulls the hook?', def: 'hang', physical: true, options: [{ v: 'hang', label: 'A hanging object' }, { v: 'winch', label: 'The winch' }] },
      { key: 'o', type: 'choice', label: 'Object', def: 'apple', physical: true, options: ORD.map(v => ({ v, label: OBJ[v].n })), show: s => s.P.mode === 'hang' },
      { key: 'F', type: 'range', label: 'Pull of the winch', min: 0, max: 10, step: .5, dec: 1, unit: 'N', def: 5, show: s => s.P.mode === 'winch' }
    ],
    reads: [{ k: 'f', label: 'Pull on the hook' }, { k: 'x', label: 'Stretch of the spring' }, { k: 'd', label: 'Direction of the pull' }, { k: 'm', label: 'Mass of the object' }], table: true, tableTitle: 'Your measurements',
    steps: ['Choose an object and guess its pull in newtons.', 'Press Lower the platform. Read the scale when the object hangs freely.', 'Measure all four objects and fill the table.', 'Switch to the winch. See how much each extra newton stretches the spring.'],
    remember: ['Force is measured in newtons (N) with a spring balance.', 'Twice the pull stretches this spring twice as far.', 'The Earth pulls a 100 g object downwards with about 1 N.'],
    auto: [{ set: { mode: 'hang', o: 'apple' }, say: 'The Earth pulls the apple down, and the apple pulls the hook.' }, { set: { mode: 'hang', o: 'bottle' }, say: 'The bottle stretches the spring further.' }, { set: { mode: 'hang', o: 'ball' }, say: 'The small steel ball has the largest pull.' }, { set: { mode: 'winch', F: 4 }, say: 'The winch pulls with 4 N: the spring stretches 4 cm.' }, { set: { mode: 'winch', F: 8 }, say: '8 N is twice the pull and twice the stretch.' }],
    note: 'Ideal spring: 1 cm for each newton. The object’s weight uses g = 9.8 m/s².',
    build() {
      const { scene, root } = LAB.engine.stage(1.7), s0 = { root }, b = new K.Batch(), g = new T.Group(); LAB.bench(s0, 2.1, .95, -.05); root.add(g);
      const BX = -.13;
      b.add(K.rbox(.46, .03, .3, .012), M.black(), [BX + .03, .015, 0]).add(K.box(.4, .004, .002), M.cyan(1.8), [BX + .03, .017, .1505], [0, 0, 0], [1, 1, 1], true).add(K.cyl(.014, .014, .74, 28), M.steel(), [BX - .15, .39, -.06]).add(K.cyl(.026, .03, .03, 28), M.shell(), [BX - .15, .043, -.06]);
      b.add(K.rbox(.25, .036, .05, .014), M.shell(), [BX - .06, TOP + .1, -.06]).add(K.rbox(.05, .036, .1, .014), M.shell(), [BX + .045, TOP + .1, -.03]).add(K.cyl(.022, .022, .05, 28), M.paint(0xff9d1e), [BX - .15, TOP + .1, -.06]).add(K.cyl(.006, .006, .06, 16), M.steel(), [BX + .045, TOP + .055, 0]);
      // balance: caps, scale plate
      const X = BX + .045; b.add(K.cyl(.03, .03, .018, 48), M.black(), [X, TOP + .012, 0]).add(K.cyl(.0305, .0305, .006, 48), M.paint(0xff9d1e), [X, TOP - .001, 0]); const BOT = TOP - .215; b.add(K.lathe([[.007, -.009], [.03, -.009], [.03, .009], [.007, .009]], 48), M.black(), [X, BOT, 0]);
      b.build(g); const zero = TOP - REST;
      const plate = K.mesh(new T.PlaneGeometry(.05, .2), new T.MeshStandardMaterial({ roughness: .5, emissive: 0xffffff, emissiveIntensity: .22, map: null }), [X, TOP - .107, -.011], null, false), tx = K.canvasTex(512, 2048, (c, w, h) => {
        const u = h / .2, y = N => (TOP - .007 - (zero - N / 100)) * u; c.fillStyle = '#f5f8fb'; c.fillRect(0, 0, w, h); c.fillStyle = '#0c2340'; c.textBaseline = 'middle'; c.textAlign = 'right';
        for (let i = 0; i <= 50; i++) { const q = y(i / 5), big = i % 5 === 0; c.fillRect(w * .62 + (big ? 0 : 60), q - (big ? 4 : 2), w * .3 - (big ? 0 : 60), big ? 8 : 4); if (big) { c.font = '800 84px system-ui,sans-serif'; c.fillText(i / 5, w * .3, q); } } c.font = '800 110px system-ui,sans-serif'; c.textAlign = 'center'; c.fillStyle = '#dc143c'; c.fillText('N', w * .5, h * .1);
      }); plate.material.map = plate.material.emissiveMap = tx; g.add(plate);
      const tube = K.mesh(new T.CylinderGeometry(.028, .028, .2, 56, 1, true), M.glass(0xd8f1ff, .13), [X, TOP - .107, 0], null, false); g.add(tube);
      const helix = (() => { const p = [], n = 13; for (let i = 0; i <= n * 20; i++) { const a = i / 20 * DIM, y = -i / (n * 20); p.push(new T.Vector3(Math.cos(a) * .009, y, Math.sin(a) * .009)); } return new T.TubeGeometry(new T.CatmullRomCurve3(p), n * 24, .0013, 8); })(), spring = K.mesh(helix, M.metal(0x3c4c5e, .3)); spring.position.set(X, TOP - .004, 0); g.add(spring);
      const nor = helix.attributes.normal; nor.needsUpdate = true;
      const ptr = new T.Group(); ptr.add(K.mesh(K.cyl(.0135, .0135, .004, 32), M.paint(0xdc143c)), K.mesh(K.rbox(.048, .0028, .003, .001), M.glow(0xff2f55, 1), [0, 0, -.005], null, false), K.mesh(K.cyl(.0024, .0024, HOOK + .04, 14), M.steel(), [0, -(HOOK + .04) / 2, 0]), K.mesh(K.tube([[0, 0, 0], [0, -.008, 0], [.008, -.014, 0], [.008, -.022, 0], [0, -.027, 0], [-.008, -.021, 0]], .0024, 40, 10, false, .5), M.steel(), [0, -HOOK - .04, 0])); g.add(ptr);
      // lifting platform
      const lift = new T.Group(), post = K.mesh(K.cyl(.011, .011, 1, 24), M.chrome(), null, null); lift.add(K.mesh(K.cyl(.062, .062, .01, 56), M.shell(), [0, -.005, 0]), K.mesh(new T.TorusGeometry(.0625, .002, 8, 80), M.cyan(1.8), [0, -.005, 0], [Math.PI / 2, 0, 0], false), K.mesh(K.cyl(.02, .02, .012, 28), M.black(), [0, -.015, 0])); g.add(lift, post); g.add(K.mesh(K.cyl(.024, .03, .05, 32), M.black(), [X, .05, 0]));
      // winch
      const winch = new T.Group(), drum = K.mesh(K.zcyl(.02, .02, .05, 32), M.copper(), [0, .075, 0]), cable = K.link(M.steel(), .0014); winch.position.set(X, 0, 0); winch.add(K.mesh(K.rbox(.1, .03, .1, .01), M.shell(), [0, .045, 0]), drum); for (const z of [-.034, .034]) winch.add(K.mesh(K.rbox(.05, .06, .012, .006), M.black(), [0, .075, z])); g.add(winch, cable); const ring = K.mesh(new T.TorusGeometry(.006, .0014, 8, 24), M.steel()); g.add(ring);
      // objects: one on the hook, the others in trays
      const hung = {}, tray = {}; ORD.forEach((k, i) => { hung[k] = MAKE[k](); g.add(hung[k]); tray[k] = MAKE[k](); const tb = new T.Group(); tb.position.set(...[[.17, 0, .07], [.23, 0, -.12], [.39, 0, -.12], [.33, 0, .07]][i]); tb.add(K.mesh(K.cyl(.064, .068, .014, 56), M.black(), [0, .007, 0]), K.mesh(new T.TorusGeometry(.0645, .0018, 8, 80), M.gold(), [0, .0135, 0], [Math.PI / 2, 0, 0], false)); tray[k].position.y = .014 + OBJ[k].h + (k === 'ball' ? .001 : 0); tb.add(tray[k]); g.add(tb); tray[k].tb = tb; });
      // readout
      const sc = K.screen(.25, .29, 640); sc.position.set(.24, .5, -.2); g.add(K.mesh(K.rbox(.27, .31, .014, .008), M.black(), [.24, .5, -.209]), sc, K.mesh(K.cyl(.006, .006, .34, 14), M.steel(), [.24, .17, -.215]), K.mesh(K.cyl(.05, .055, .012, 40), M.black(), [.24, .006, -.215]));
      const dial = (c, w, h, f) => { // close-up of the scale
        c.textAlign = 'left'; c.fillStyle = '#a9c8dc'; c.font = '600 38px system-ui,sans-serif'; c.fillText('Scale close-up', 34, 62); const y = N => 118 + N * (h - 176) / 10; c.textBaseline = 'middle';
        for (let i = 0; i <= 50; i++) { const b = i % 5 === 0; c.fillStyle = b ? '#e6f6ff' : '#5f8fae'; c.fillRect(110, y(i / 5) - (b ? 3 : 1.5), b ? 90 : 48, b ? 6 : 3); if (b) { c.font = '700 42px system-ui,sans-serif'; c.textAlign = 'right'; c.fillText(i / 5, 92, y(i / 5)); } }
        c.fillStyle = '#ff3d62'; c.fillRect(110, y(f) - 5, 150, 10); c.beginPath(); c.moveTo(250, y(f)); c.lineTo(290, y(f) - 22); c.lineTo(290, y(f) + 22); c.fill(); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#a9c8dc'; c.font = '600 46px system-ui,sans-serif'; c.fillText('PULL', 455, 330); c.fillStyle = '#6db8ff'; c.font = '800 104px system-ui,sans-serif'; c.fillText(F(f, 1), 455, 440); c.font = '700 54px system-ui,sans-serif'; c.fillText('newtons', 455, 510);
      };
      const ar = K.force(.0052), box = new T.Group(); box.rotation.z = -Math.PI / 2; box.add(ar); g.add(box); const done = {};
      const s = LAB.timed({
        scene, root, mirror: s0.mirror, cam: { target: [.045, .335, 0], dir: [.1, .13, 1], w: .94, h: .69, wNarrow: .7, min: .32, max: 1.7, floor: .12, pan: .2 }, tmax: 4,
        W: () => OBJ[s.P.o].m * G, hang: () => s.P.mode === 'hang', x1: () => s.hang() ? s.W() / KS : s.P.F / KS, drop: () => K.smooth(s.t / 3.4) * (s.x1() + .035), force: () => s.hang() ? Math.min(s.W(), KS * s.drop()) : s.P.F * K.smooth(s.t / 2),
        manual() { s.P.F = 5; }, onParam(k) { if (k === 'F') { s.t = s.tmax; s.done = true; s.live = true; } },
        reset() { s.tmax = s.hang() ? 4 : 2.4; s.live = false; s.restart(); },
        sync() {
          const f = s.force(), x = f / KS, h = s.hang(), yh = zero - x - HOOK - .0635; spring.scale.y = REST + x; ptr.position.set(X, zero - x, 0);
          for (const k of ORD) { const on = h && k === s.P.o; hung[k].visible = on; tray[k].visible = !on; } if (h) hung[s.P.o].position.set(X, yh - .003, 0);
          lift.visible = post.visible = h; const y0 = zero - HOOK - .0665 - OBJ[s.P.o].h, yl = Math.max(.1, y0 - s.drop()); lift.position.set(X, yl, 0); post.position.set(X, (yl + .06) / 2, 0); post.scale.y = Math.max(.01, yl - .06);
          winch.visible = cable.visible = ring.visible = !h; if (!h) { ring.position.set(X, yh, 0); cable.put([X, yh - .006, 0], [X, .095, 0]); drum.rotation.z = -x / .02; }
          box.position.set(X + .062, zero - x - HOOK - .03, 0); ar.put([0, 0, 0], 0, f * .0165, false); sc.set(F(f, 2), (c, w, q) => dial(c, w, q, f));
        },
        clock: () => s.done ? 'reading ready' : !s.t ? 'ready' : s.hang() ? 'the platform is moving down' : 'the winch is pulling',
        read() {
          const f = s.force(), o = OBJ[s.P.o], h = s.hang(), free = h && f >= s.W() - 1e-9; if (s.done && h) done[s.P.o] = 1;
          return { r: { f: F(f, 2) + ' N', x: F(f / KS * 100, 2) + ' cm', d: 'down ↓', m: h ? F(o.m * 1000, 0) + ' g' : 'none' }, table: { head: ['Object', 'Mass', 'Pull'], rows: ORD.map(k => [OBJ[k].n, F(OBJ[k].m * 1000, 0) + ' g', done[k] ? F(OBJ[k].m * G, 2) + ' N' : '?']) },
            verdict: h ? free ? ['equation rest', `${o.n}: ${F(f, 2)} N`, `The ${o.n.toLowerCase()} hangs freely. Its pull on the hook is as large as the Earth’s pull on it.`] : ['equation', 'The platform still holds the object', 'Read the scale when the object hangs freely.'] : ['equation', `Winch: ${F(f, 1)} N downwards`, `The spring stretches 1 cm for each newton, so ${F(f, 1)} N stretches it ${F(f / KS * 100, 1)} cm.`] };
        }
      });
      s.clear = () => { for (const k in done) delete done[k]; };
      s.labels = [{ cls: 'cyan', text: () => s.force() > .05 ? `Pull ${F(s.force(), 1)} N` : '', at: v => v.set(X + .1, box.position.y - s.force() * .0165 * .5, 0), lift: -10, pr: 5 }, { text: 'Spring balance', at: v => v.set(X - .1, TOP - .09, 0), lift: 0, pr: 3 }, { text: () => s.hang() ? 'Platform' : 'Winch', at: v => s.hang() ? v.set(X - .06, lift.position.y, 0) : v.set(X - .05, .06, 0), lift: 12, pr: 1 }, ...ORD.map(k => ({ text: () => tray[k].visible ? OBJ[k].n : '', at: v => v.set(tray[k].tb.position.x, .014 + OBJ[k].h, tray[k].tb.position.z), lift: 6, pr: 0 }))];
      return s;
    }
  });

})();

/* ===== tabs/4-touch-or-no-touch ===== */
/* Tab 4: four stations. Contact push, contact pull, magnetic push, magnetic pull. Each cart is moved by its own equation of motion. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, m = 2, C = 25, FR = .8, HC = .11, MR = .05, ML = .05, V = .3, Y = .115, TW = .012;
  const ST = { 1: { x: -.69, z: -.4, push: 1, mag: 0, n: 'Palm pushes', x0: -.22, sh: -.39 }, 2: { x: -.69, z: .4, push: 0, mag: 0, n: 'Cable pulls', x0: -.2, sh: .03 }, 3: { x: .69, z: -.4, push: 1, mag: 1, n: 'Like poles push', x0: -.22, sh: -.39 }, 4: { x: .69, z: .4, push: 0, mag: 1, n: 'Unlike poles pull', x0: -.2, sh: .03 } }, IDS = [1, 2, 3, 4];
  LAB.tabs.push({
    nav: 'Touch or no touch', title: 'Can a force act without touching?', startLabel: 'Start test', hold: 2.6,
    explain: 'Some pushes and pulls need contact. Magnets can push and pull across a gap. Slide a glass shield into the gap to find out which forces still act.',
    params: [
      { key: 'g', type: 'choice', label: 'Glass shield', def: 0, physical: true, options: [{ v: 0, label: 'Out' }, { v: 1, label: 'In the gap' }] },
      { key: 'st', type: 'choice', label: 'Station to run', def: 0, physical: true, options: [{ v: 0, label: 'All' }, { v: 1, label: '1' }, { v: 2, label: '2' }, { v: 3, label: '3' }, { v: 4, label: '4' }] }
    ],
    reads: [{ k: 1, label: '1 · Palm, touching', c: 'amber' }, { k: 3, label: '3 · Like poles, no touch', c: 'amber' }, { k: 2, label: '2 · Cable, touching', c: 'cyan' }, { k: 4, label: '4 · Unlike poles, no touch', c: 'cyan' }],
    steps: ['Press Start test with the shield out. All four carts move.', 'Sort the stations: which are pushes, and which are pulls?', 'Put the glass shield in the gap and test again.', 'Run one station at a time and explain what the glass changes.'],
    remember: ['A contact force acts only while the objects touch: a palm, a cable, a foot on a ball.', 'A non-contact force acts across a gap. Magnetic force and gravity are examples.', 'Like poles push each other away. Unlike poles pull each other together.'],
    auto: [{ set: { g: 0, st: 0 }, say: 'Shield out: all four carts are pushed or pulled.' }, { set: { g: 1, st: 0 }, say: 'Shield in: only the magnetic forces still act.' }, { set: { g: 0, st: 3 }, say: 'Like poles: a push without touching.' }, { set: { g: 1, st: 4 }, say: 'Unlike poles pull straight through the glass.' }],
    note: 'Carts: 2 kg. Glass is not magnetic, so it does not block a magnet.',
    build() {
      const { scene, root } = LAB.engine.stage(4.4), s0 = { root }, magF = LAB.magnetForce(MR, ML, .4), g = new T.Group(), b = new K.Batch(); LAB.bench(s0, 3.3, 1.5, 0); root.add(g);
      const cartGeo = (o, q) => { const c = new K.Batch(); c.add(K.rbox(.2, .05, .15, .015), M.black(), [0, .06, 0]).add(K.rbox(.19, .075, .14, .02, 3), M.shell(q.push ? 0xe3e8ee : 0xe3e8ee), [0, .115, 0]).add(K.rbox(.1, .012, .09, .005), M.black(), [0, .156, 0]).add(K.box(.12, .008, .002), q.push ? M.glow(K.PUSH, 1.1) : M.glow(K.PULL, 1.1), [0, .1, .0705], [0, 0, 0], [1, 1, 1], true); for (const x of [-.065, .065]) for (const z of [-.06, .06]) c.add(K.zcyl(.022, .022, .02, 24), M.steel(), [x, .042, z]).add(K.zcyl(.012, .012, .024, 20), M.paint(0xff9d1e), [x, .042, z]); c.build(o); };
      const R = {};
      for (const i of IDS) {
        const q = ST[i], o = new T.Group(); o.position.set(q.x, 0, q.z); g.add(o); const tb = new K.Batch();
        tb.add(K.rbox(1.3, .016, .3, .006), M.shell(0x45546a), [0, .006, 0]); for (const z of [-.06, .06]) tb.add(K.rbox(1.22, .012, .022, .004), M.steel(), [0, .018, z]); tb.add(K.box(1.2, .004, .006), q.push ? M.glow(K.PUSH, 1) : M.glow(K.PULL, 1), [0, .015, .138], [0, 0, 0], [1, 1, 1], true);
        for (let k = 0; k <= 12; k++) tb.add(K.box(.003, .002, k % 2 ? .02 : .035), M.white(.5), [-.6 + k * .1, .015, .115], [0, 0, 0], [1, 1, 1], true); tb.add(K.rbox(.03, .07, .12, .01), M.paint(0xff9d1e), [q.push ? .62 : .39, .05, 0]); tb.build(o);
        const cart = new T.Group(); cartGeo(cart, q); o.add(cart); const src = new T.Group(), sb = new K.Batch(), S = q.push ? 1 : -1; o.add(src); // front face of the source at x = 0
        if (q.mag) { const mg = LAB.magnet(MR, ML, 1); mg.position.set(-S * HC + S * ML / 2, Y, 0); cart.add(mg); /* cart magnet: N on +x end */
          const ms = LAB.magnet(MR, ML, q.push ? -1 : 1); ms.position.set(-S * ML / 2, Y, 0); src.add(ms); if (!q.push) mg.position.x = HC - ML / 2; else { mg.rotation.z = 0; mg.scale.x = 1; }
          sb.add(K.xlathe([[0, 0], [.056, 0], [.056, .03], [.03, .045], [0, .045]], 40), M.black(), [-S * (ML - .012), Y, 0], [0, S > 0 ? Math.PI : 0, 0]); }
        if (i !== 2) { const x = -S * (q.mag ? .1 : .085); sb.add(K.rbox(.13, .03, .16, .01), M.black(), [x - S * .01, .036, 0]).add(K.rbox(.05, .11, .07, .015), M.shell(), [x, .09, 0]).add(K.rbox(.075, .05, .09, .015), M.paint(0xff9d1e), [x, .15, 0]); }
        if (i === 1) sb.add(K.rbox(.018, .1, .12, .008), M.rubber(), [-.009, Y, 0]).add(K.cyl(.018, .018, .06, 24), M.chrome(), [-.045, Y, 0], [0, 0, Math.PI / 2]);
        let cable, hook, drum; if (i === 2) { sb.add(K.rbox(.12, .03, .16, .01), M.black(), [.06, .03, 0]); for (const z of [-.05, .05]) sb.add(K.rbox(.07, .1, .014, .01), M.shell(), [.06, .09, z]); drum = K.mesh(K.zcyl(.032, .032, .084, 32), M.copper(), [.06, Y, 0]); src.add(drum, K.mesh(K.box(.01, .05, .087), M.black(), [.06, Y, 0])); cable = K.link(M.gold(.7), .0045); hook = K.mesh(new T.TorusGeometry(.012, .004, 10, 28), M.steel()); o.add(cable, hook); cart.add(K.mesh(K.cyl(.006, .006, .03, 14), M.steel(), [HC + .003, Y, 0], [0, 0, Math.PI / 2])); }
        sb.build(src);
        const glass = new T.Group(); glass.position.x = q.sh; glass.add(K.mesh(K.rbox(TW, .26, .27, .004), M.glass(0xa9e4ff, .3), [0, .15, 0]), K.mesh(K.rbox(.03, .02, .3, .006), M.black(), [0, .022, 0])); for (const z of [-.14, .14]) glass.add(K.mesh(K.rbox(.016, .27, .012, .004), M.steel(), [0, .15, z])); glass.add(K.mesh(K.box(.014, .005, .27), M.cyan(1.6), [0, .283, 0], null, false)); o.add(glass);
        const ar = K.force(.0115); o.add(ar); R[i] = { q, o, cart, src, glass, ar, cable, hook, drum, S };
      }
      const bd = K.screen(1.9, .5, 1280), COL = ['#ff6b86', '#6db8ff']; bd.position.set(0, .5, -.76); g.add(bd, K.mesh(K.rbox(1.95, .55, .03, .015), M.black(), [0, .5, -.778])); for (const x of [-.7, .7]) g.add(K.mesh(K.cyl(.012, .012, .3, 16), M.steel(), [x, .12, -.785]));
      const board = (c, w, h) => { // live summary: columns touch / no touch, rows push / pull
        c.textAlign = 'center'; c.font = '800 44px system-ui,sans-serif'; c.fillStyle = '#d6f1ff'; c.fillText('TOUCHING', w * .33, 62); c.fillText('NOT TOUCHING', w * .77, 62); c.fillStyle = 'rgba(90,200,255,.4)'; c.fillRect(w * .11, 88, w * .87, 3); c.fillRect(w * .55, 24, 3, h - 48); c.fillRect(w * .11, 208, w * .87, 3);
        IDS.forEach(i => { const q = ST[i], y = q.push ? 165 : 285; c.fillStyle = COL[q.push ? 0 : 1]; c.font = '800 40px system-ui,sans-serif'; if (!q.mag) c.fillText(q.push ? 'PUSH' : 'PULL', w * .055, y); c.font = '700 50px system-ui,sans-serif'; c.fillText(s.state(i), q.mag ? w * .77 : w * .33, y); }); };
      const s = LAB.timed({
        scene, root, mirror: s0.mirror, R, cam: { target: [0, .2, 0], dir: [.05, .36, 1], w: 2.9, h: 1.5, wNarrow: 2.8, min: .28, max: 1.7, floor: -.2 }, tmax: 5, run: i => !s.P.st || s.P.st === i,
        reset() { for (const i of IDS) { const r = R[i]; Object.assign(r, { x: r.q.x0, v: 0, f: 0, fs: 0, src0: i === 2 ? .5 : r.S * -.5 }); r.p = r.src0; r.rope = r.p - (r.x + HC); } s.restart(); },
        adv(dt) { // small fixed steps
          s.acc = (s.acc || 0) + dt; const h = .001; while (s.acc >= h) { s.acc -= h; const go = s.clk > .4; s.clk += h; for (const i of IDS) { const r = R[i], q = r.q; if (!s.run(i)) continue; const face = r.x - r.S * HC, gl = s.P.g; let f = 0;
            if (i === 1) { const lim = gl ? q.sh - TW / 2 : .24; if (go) r.p = Math.min(lim, r.p + V * h); const d = r.p - face; f = d > 0 ? Math.max(0, 4000 * d + 60 * ((r.p < lim ? V : 0) - r.v)) : 0; }
            if (i === 2) { if (go && !gl) r.rope = Math.max(.24, r.rope - (r.rope > .24 ? V * h : 0)); const d = gl ? 0 : r.p - (r.x + HC) - r.rope; f = d > 0 ? Math.max(0, 4000 * d + 60 * ((r.rope > .24 ? V : 0) - r.v)) : 0; }
            if (i === 3) { const lim = gl ? q.sh - TW / 2 - .004 : .1, want = Math.min(lim, face - .11); if (go && r.p < want) r.p = Math.min(want, r.p + V * h); f = magF(face - r.p); }
            if (i === 4) { const lo = gl ? q.sh + TW / 2 + .05 : -9, right = r.x + HC, want = K.clamp(right + .12, lo, .47); if (go) r.p += K.clamp(want - r.p, -V * h, V * 1.5 * h); f = magF(r.p - right); }
            const net = f - C * r.v; if (r.v < 1e-4 && f <= FR) r.v = 0; else r.v = Math.max(0, r.v + (net - FR) / m * h); r.x += r.v * h;
            const stop = !q.push && gl ? q.sh - TW / 2 - HC : (q.push ? .6 : .372) - HC; if (r.x > stop) { r.x = stop; r.v = 0; } r.f = f; r.fs += (f - r.fs) * .02; } }
        },
        sync() {
          bd.set(IDS.map(i => s.state(i)).join(), board);
          for (const i of IDS) { const r = R[i], on = s.run(i); r.cart.position.x = r.x; r.src.position.x = r.p; r.glass.visible = !!s.P.g; const L = on && r.fs > .3 ? .05 + r.fs * .016 : 0; r.ar.put([r.x, .235, 0], 0, Math.min(.42, L), r.q.push);
            if (i === 2) { const e = s.P.g ? r.q.sh + TW / 2 + .014 : r.x + HC + .028; r.hook.position.set(e, Y, 0); r.cable.put([e + .012, Y, 0], [r.p + .06, Y, 0]); r.drum.rotation.z = -(r.x) / .032; } }
        },
        state(i) { const r = R[i]; if (!s.run(i)) return 'not running'; const act = r.fs > .3; return act ? (r.v > .01 ? `${F(r.fs, 1)} N, moving` : `${F(r.fs, 1)} N, at rest`) : s.t && s.P.g && !r.q.mag ? '0 N, blocked' : '0 N'; },
        clock: () => s.done ? 'test finished' : s.t ? 't = ' + F(s.t) + ' s' : 'ready',
        read() {
          const r = {}; IDS.forEach(i => { r[i] = s.state(i); }); const g = s.P.g;
          return { r, verdict: g ? ['equation rest', 'Glass in the gap: magnets still work', 'The palm and the cable cannot reach their carts. The magnets push and pull through the glass, because a magnetic force does not need contact.'] : ['equation', 'Four forces: two pushes, two pulls', 'The palm and the cable touch their carts. The magnets never touch theirs, yet those carts move too.'] };
        }
      });
      s.step = dt => { if (!s.t) { s.clk = 0; s.acc = 0; } s.t = Math.min(s.tmax, s.t + dt); s.adv(dt); s.done = s.t >= s.tmax - 1e-6; };
      s.labels = IDS.flatMap(i => { const r = R[i], q = r.q; return [{ cls: q.push ? 'amber' : 'cyan', text: () => `${i} · ${q.n}`, at: v => v.set(q.x - .38, .02, q.z + .15), lift: -26, pr: 3 }, { cls: q.push ? 'amber' : 'cyan', text: () => s.run(i) && r.fs > .3 ? F(r.fs, 1) + ' N' : '', at: v => v.set(q.x + r.x + .12, .25, q.z), lift: 10, pr: 5 }]; });
      return s;
    }
  });
})();

/* ===== tabs/5-magnets ===== */
/* Tab 5: two neodymium magnets on a rail. The force and the field are calculated from their pole faces. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, R = .025, L = .03, Y = .17, FAR = 20, NEAR = 4;
  LAB.tabs.push({
    nav: 'Magnets', title: 'Push or pull across a gap', startLabel: 'Close the gap', hold: 2.4,
    explain: 'Two strong magnets face each other. The poles decide whether magnet B is pushed or pulled. The gap decides how large the force is.',
    params: [
      { key: 'pol', type: 'choice', label: 'Facing poles', def: 1, options: [{ v: 1, label: 'Unlike: N and S' }, { v: -1, label: 'Like: N and N' }] },
      { key: 'g', type: 'range', label: 'Gap between the magnets', min: NEAR, max: FAR, step: .5, dec: 1, unit: 'cm', def: 10 }
    ],
    reads: [{ k: 'f', label: 'Force on magnet B' }, { k: 'k', label: 'Kind of force' }, { k: 'd', label: 'Direction on B' }, { k: 'h', label: 'Compared with a 10 cm gap' }],
    steps: ['Set the gap to 10 cm and read the force.', 'Halve the gap to 5 cm. How many times larger is the force?', 'Change the facing poles and see the arrow turn round.', 'Follow the glowing point on the graph as you move the slider.'],
    remember: ['Unlike poles attract: a pull. Like poles repel: a push.', 'The magnets do not need to touch.', 'The magnetic force grows quickly as the gap gets smaller.'],
    auto: [{ set: { pol: 1 }, say: 'Unlike poles: magnet B is pulled towards magnet A.' }, { set: { pol: -1 }, say: 'Like poles: magnet B is pushed away from magnet A.' }],
    note: 'Calculated for magnets 5 cm wide and 3 cm long. The clamps hold them in place.',
    build() {
      const { scene, root } = LAB.engine.stage(1.3), s0 = { root }, fF = LAB.magnetForce(R, L, 1.2), g = new T.Group(), b = new K.Batch(); LAB.bench(s0, 2.1, .95, -.08); root.add(g);
      b.add(K.rbox(.62, .022, .13, .008), M.black(), [0, .011, 0]).add(K.box(.58, .003, .002), M.cyan(1.8), [0, .012, .0655], [0, 0, 0], [1, 1, 1], true); for (const z of [-.036, .036]) b.add(K.cyl(.0065, .0065, .6, 20), M.steel(), [0, .034, z], [0, 0, Math.PI / 2]); for (const x of [-.302, .302]) b.add(K.rbox(.016, .036, .11, .006), M.shell(0x8d9aa8), [x, .036, 0]);
      for (let i = -28; i <= 28; i++) b.add(K.box(.0012, .001, i % 5 ? .008 : .015), M.white(.7), [i * .01, .0225, .052], [0, 0, 0], [1, 1, 1], true); b.build(g);
      const side = S => { // carriage; magnet face towards the gap at x = 0
        const o = new T.Group(), q = new K.Batch(), x = -S * (L + .018); q.add(K.rbox(.07, .026, .1, .008), M.shell(0x9fabb8), [x, .046, 0]).add(K.rbox(.026, .07, .036, .008), M.shell(0x8d9aa8), [x, .09, 0]).add(K.xlathe([[0, 0], [.029, 0], [.029, .012], [.02, .022], [.014, .045], [0, .045]], 48), M.black(), [-S * (L - .004), Y, 0], [0, S > 0 ? Math.PI : 0, 0]).add(K.rbox(.024, .05, .05, .01), M.paint(0xff9d1e), [x, Y - .03, 0]).add(K.box(.02, .002, .002), M.gold(), [x, .06, .0505], [0, 0, 0], [1, 1, 1], true); q.build(o); g.add(o); return o; };
      const A = side(1), B = side(-1), ma = LAB.magnet(R, L, 1), mbU = LAB.magnet(R, L, 1), mbL = LAB.magnet(R, L, -1); ma.position.set(-L / 2, Y, 0); A.add(ma); for (const q of [mbU, mbL]) { q.position.set(L / 2, Y, 0); B.add(q); }
      const ar = K.force(.0052); g.add(ar);
      // graph
      const gr = K.screen(.36, .19, 768); gr.position.set(0, .4, -.2); g.add(K.mesh(K.rbox(.378, .208, .012, .007), M.black(), [0, .4, -.208]), gr); for (const x of [-.12, .12]) g.add(K.mesh(K.cyl(.0045, .0045, .32, 14), M.steel(), [x, .16, -.212]));
      const YM = 60, graph = (c, w, h, gap, pol) => { const X = v => 96 + v / FAR * (w - 130), Yy = v => h - 66 - Math.min(v, YM) / YM * (h - 112), col = pol > 0 ? '#6db8ff' : '#ff6b86'; c.strokeStyle = 'rgba(110,190,235,.22)'; c.lineWidth = 2; c.fillStyle = '#a9c8dc'; c.font = '600 24px system-ui,sans-serif';
        c.textAlign = 'right'; for (let v = 0; v <= YM; v += 10) { c.beginPath(); c.moveTo(X(0), Yy(v)); c.lineTo(X(FAR), Yy(v)); c.stroke(); c.fillText(v, 84, Yy(v) + 8); } c.textAlign = 'center'; for (let v = 0; v <= FAR; v += 4) { c.beginPath(); c.moveTo(X(v), Yy(0)); c.lineTo(X(v), Yy(YM)); c.stroke(); c.fillText(v, X(v), h - 36); } c.fillText('gap (cm)', w / 2 + 30, h - 8); c.textAlign = 'left'; c.fillText('force (N)', 20, 30);
        c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); for (let v = NEAR; v <= FAR; v += .2) c.lineTo(X(v), Yy(fF(v / 100))); c.stroke(); const f = fF(gap / 100); c.setLineDash([8, 8]); c.lineWidth = 2; c.beginPath(); c.moveTo(X(gap), Yy(0)); c.lineTo(X(gap), Yy(f)); c.lineTo(X(0), Yy(f)); c.stroke(); c.setLineDash([]); c.fillStyle = '#ffd257'; c.beginPath(); c.arc(X(gap), Yy(f), 11, 0, 7); c.fill(); c.textAlign = 'right'; c.font = '800 52px system-ui,sans-serif'; c.fillStyle = col; c.fillText(`${pol > 0 ? 'Pull' : 'Push'} ${F(f, f < 10 ? 2 : 1)} N`, w - 40, 104); };
      // field lines in the upright plane through the axis
      const MAXS = 9000, lp = new Float32Array(MAXS * 12), li = new Uint32Array(MAXS * 6); for (let i = 0; i < MAXS; i++) [0, 1, 2, 2, 1, 3].forEach((k, j) => { li[i * 6 + j] = i * 4 + k; }); const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(lp, 3)); lg.setIndex(new T.BufferAttribute(li, 1)); const lines = new T.Mesh(lg, new T.MeshBasicMaterial({ color: 0x3fbdf2, transparent: true, opacity: .62, side: T.DoubleSide, depthWrite: false })); lines.frustumCulled = false; g.add(lines);
      const cones = new T.InstancedMesh(new T.ConeGeometry(.0032, .009, 12).rotateZ(-Math.PI / 2), M.cyan(1.1), 60); cones.frustumCulled = false; g.add(cones);
      const ring = []; for (const [r, n] of [[.18, 3], [.5, 8], [.8, 12]]) for (let i = 0; i < n; i++) ring.push([r * R * Math.cos(i / n * K.TAU + .1), r * R * Math.sin(i / n * K.TAU + .1), (r < .3 ? .12 : r < .6 ? .33 : .55) / n]);
      const drawField = (gap, pol) => {
        const d = gap / 200, sh = [[-d, 1], [-d - L, -1], [d, -pol], [d + L, pol]], fx = [0, 0], H = (x, y) => { let a = 0, e = 0; for (const [X, q] of sh) for (const p of ring) { const dx = x - X, dy = y - p[0], r2 = dx * dx + dy * dy + p[1] * p[1] + 4e-6, k = q * p[2] / (r2 * Math.sqrt(r2)); a += dx * k; e += dy * k; } const l = Math.hypot(a, e) || 1; fx[0] = a / l; fx[1] = e / l; };
        let n = 0, cn = 0; const ds = .003, mx = new T.Matrix4(), qn = new T.Quaternion(), up = new T.Vector3(0, 0, 1), one = new T.Vector3(1, 1, 1);
        for (const [X, q] of sh) { const out = (X === -d || X === d + L) ? 1 : -1; for (let i = 0; i < 9; i++) {
          let x = X + out * .0015, y = (i - 4) / 4 * R * .94; const pts = [[x, y]]; let end = 0;
          for (let k = 0; k < 230; k++) { H(x, y); const hx = x + fx[0] * q * ds / 2, hy = y + fx[1] * q * ds / 2; H(hx, hy); x += fx[0] * q * ds; y += fx[1] * q * ds; if (Math.abs(x) > .3 || y > .125 || y < -.115) { end = 2; break; } if (Math.abs(y) < R && ((x > -d - L && x < -d) || (x > d && x < d + L))) { end = 1; break; } pts.push([x, y]); }
          if (q < 0 && end !== 2) continue; // already drawn from the north pole
          for (let k = 0; k < pts.length - 1 && n < MAXS; k++) { const a = pts[k], c = pts[k + 1], e = pts[Math.min(k + 2, pts.length - 1)], w = .00062, t = (p, r) => { const l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1; return [-(r[1] - p[1]) / l * w, (r[0] - p[0]) / l * w]; }, n1 = t(pts[Math.max(0, k - 1)], c), n2 = t(a, e), o = n * 12; lp.set([a[0] + n1[0], Y + a[1] + n1[1], 0, a[0] - n1[0], Y + a[1] - n1[1], 0, c[0] + n2[0], Y + c[1] + n2[1], 0, c[0] - n2[0], Y + c[1] - n2[1], 0], o); n++; }
          if (pts.length > 14 && i % 2 === 0 && cn < 60) { const k = pts.length >> 1, a = pts[k], c = pts[k + 1] || a; qn.setFromAxisAngle(up, Math.atan2((c[1] - a[1]) * q, (c[0] - a[0]) * q)); cones.setMatrixAt(cn++, mx.compose(new T.Vector3(a[0], Y + a[1], 0), qn, one)); }
        } }
        lg.setDrawRange(0, n * 6); lg.attributes.position.needsUpdate = true; cones.count = cn; cones.instanceMatrix.needsUpdate = true;
      };
      let fk = '';
      const s = LAB.timed({
        scene, root, mirror: s0.mirror, live: true, tmax: 7, fF, cam: { target: [0, .262, 0], dir: [.1, .16, 1], w: .74, h: .535, wNarrow: .62, min: .35, max: 1.8, floor: .1, pan: .15 },
        f: () => fF(s.P.g / 100), reset() { s.P.g = FAR; s.restart(); }, manual() { s.P.g = 10; s.t = s.tmax; s.done = true; }, onParam() { s.t = s.tmax; s.done = true; },
        sync() {
          const p = s.P, d = p.g / 200; A.position.x = -d; B.position.x = d; mbU.visible = p.pol > 0; mbL.visible = p.pol < 0; ar.put([d + L / 2, Y + .062, 0], p.pol > 0 ? Math.PI : 0, s.f() * .0028, p.pol < 0);
          const key = p.g.toFixed(2) + p.pol; if (key !== fk) { fk = key; drawField(p.g, p.pol); } gr.set(key, (c, w, h) => graph(c, w, h, p.g, p.pol));
        },
        clock: () => 'gap ' + F(s.P.g, 1) + ' cm',
        read() {
          const f = s.f(), u = s.P.pol > 0, r = f / fF(.1); return { r: { f: F(f, f < 10 ? 2 : 1) + ' N', k: u ? 'pull (attraction)' : 'push (repulsion)', d: u ? '← towards A' : 'away from A →', h: Math.abs(r - 1) < .005 ? 'the same' : r > 1 ? F(r, 1) + ' times' : F(r * 100, 0) + '%' },
            verdict: ['equation', `${u ? 'Pull' : 'Push'} of ${F(f, f < 10 ? 2 : 1)} N on magnet B`, u ? 'A north pole faces a south pole. Unlike poles attract, so B is pulled towards A.' : 'Two north poles face each other. Like poles repel, so B is pushed away from A.'] };
        }
      });
      const st = s.step; s.step = dt => { st(dt); s.P.g = K.lerp(FAR, NEAR, K.smooth(s.t / 6)); };
      s.labels = [{ text: 'Magnet A', at: v => v.set(-s.P.g / 200 - L / 2, Y - R, 0), lift: -44, pr: 3 }, { text: 'Magnet B', at: v => v.set(s.P.g / 200 + L / 2, Y - R, 0), lift: -44, pr: 3 }, { cls: 'amber', text: () => s.P.pol < 0 ? 'Push ' + F(s.f(), s.f() < 10 ? 2 : 1) + ' N' : '', at: v => v.set(s.P.g / 200 + L / 2, Y + .068, 0), lift: 12, pr: 5 }, { cls: 'cyan', text: () => s.P.pol > 0 ? 'Pull ' + F(s.f(), s.f() < 10 ? 2 : 1) + ' N' : '', at: v => v.set(s.P.g / 200 + L / 2, Y + .068, 0), lift: 12, pr: 5 }, { text: 'Magnetic field lines', at: v => v.set(-.2, Y + .1, 0), lift: 8, pr: 1 }];
      return s;
    }
  });
})();

/* ===== tabs/6-challenge ===== */
/* Tab 6: dock the pod by choosing the right push or pull. The pod moves only if the force is larger than the brake force. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, m = 50, D = 1.8, BUF = .25, REACH = .95, GAP = .1;
  const MIS = {
    1: { n: 'Dock on the right', side: -1, dock: 1, f: 20, q: 'The robot stands on the left and the green dock is on the right. Push or pull?' },
    2: { n: 'Dock on the left', side: -1, dock: -1, f: 20, q: 'The robot is still on the left, but now the green dock is on its own side.' },
    3: { n: 'Strong brake', side: 1, dock: -1, f: 60, ask: 1, q: 'The brake holds the pod with up to 60 N. Choose the kind of force and make it large enough.' },
    4: { n: 'No touching', side: -1, dock: 1, f: 20, mag: 1, face: 1, q: 'The robot holds an electromagnet. The pod’s near face is a north pole. Which pole sends the pod to the right?' },
    5: { n: 'Master docking', side: 1, dock: 1, f: 80, mag: 1, face: -1, ask: 1, q: 'The pod’s near face is a south pole and the brake holds with up to 80 N. Bring the pod to the robot’s side.' }
  };
  const got = new Set(), FRESH = { act: null, pole: null, F: 20 };
  LAB.tabs.push({
    nav: 'Challenge', title: 'Dock the cargo pod', startLabel: 'Go', pips: 5, hold: 2.6,
    explain: 'Bring the pod into the green dock. Decide whether the robot must push or pull, and check that the force is large enough to beat the brake.',
    params: [
      { key: 'm', type: 'choice', label: 'Mission', def: 1, physical: true, options: [1, 2, 3, 4, 5].map(v => ({ v, label: String(v) })) },
      { key: 'act', type: 'choice', label: 'The robot will', def: 1, physical: true, options: [{ v: 1, label: 'Push' }, { v: 0, label: 'Pull' }], show: s => !s.M().mag },
      { key: 'pole', type: 'choice', label: 'Pole of the robot’s magnet', def: 1, physical: true, options: [{ v: 1, label: 'North (N)' }, { v: -1, label: 'South (S)' }], show: s => !!s.M().mag },
      { key: 'F', type: 'range', label: 'Size of the force', min: 20, max: 120, step: 10, dec: 0, unit: 'N', def: 60, physical: true, show: s => !!s.M().ask },
      { key: 'go', type: 'pad', label: 'Continue', options: [{ v: 'next', label: 'Next mission' }] }
    ],
    reads: [{ k: 'f', label: 'Force on the pod' }, { k: 'b', label: 'The brake holds up to' }, { k: 'r', label: 'Robot stands on the' }, { k: 'v', label: 'Speed of the pod' }],
    steps: ['Find the green dock. Note where the robot stands.', 'Choose push or pull. In missions 4 and 5, choose the pole instead.', 'In missions 3 and 5, also set the size of the force.', 'Press Go. If the pod goes the wrong way or stays still, change your choice.'],
    remember: ['A push sends the pod away from the robot. A pull brings it towards the robot.', 'Like poles push. Unlike poles pull.', 'The direction and the size of a force both matter.'],
    auto: [
      { set: { m: 1, act: 1, F: 60 }, say: 'The dock is away from the robot, so it pushes.' }, { set: { m: 2, act: 0, F: 60 }, say: 'The dock is on the robot’s side, so it pulls.' }, { set: { m: 3, act: 1, F: 50 }, say: '50 N is not enough: the brake holds the pod still.' }, { set: { m: 3, act: 1, F: 100 }, say: '100 N is larger than 60 N: the pod moves.' }, { set: { m: 4, pole: 1, F: 60 }, say: 'N faces N: a push without touching.' }, { set: { m: 5, pole: 1, F: 120 }, say: 'N faces S: a pull without touching.' }
    ],
    note: 'Simplified: the force and the sliding brake force stay constant while the pod moves.',
    build() {
      const { scene, root } = LAB.engine.stage(11), s0 = { root }, b = new K.Batch(), g = new T.Group(); LAB.hall(s0); root.add(g); LAB.guideway(b, 8.2);
      const lit = [], glow = c => new T.MeshStandardMaterial({ color: 0, emissive: c, emissiveIntensity: 1.4, roughness: .6 });
      for (const S of [-1, 1]) { const x = S * D, mt = glow(0x2bff88); lit.push({ S, mt }); // docking gate
        for (const e of [-1, 1]) { b.add(K.once('dk-p', () => K.rbox(.2, 1.86, .24, .05)), M.shell(0xb4bfca), [x + e * .52, .95, -.92]).add(K.once('dk-f', () => K.rbox(.34, .14, .5, .04)), M.black(), [x + e * .52, .08, -.92]).add(K.once('dk-t', () => { const q = K.extrude([[-1.04, 0], [.45, .06], [.45, .15], [-1.04, .26]], .2, .025); q.rotateY(-Math.PI / 2); return q; }), M.shell(0xb4bfca), [x + e * .52, 1.76, 0]); g.add(K.mesh(K.box(.035, 1.4, .012), mt, [x + e * .52, .98, -.797], null, false), K.mesh(K.box(.03, .012, 1.2), mt, [x + e * .52, 1.775, -.2], null, false)); }
        b.add(K.rbox(1.0, .9, .1, .03), M.frame(), [x, 1.0, -.95]).add(K.rbox(.9, .1, .1, .03), M.black(), [x, 1.86, -.92]); g.add(K.mesh(K.rbox(.86, .05, .03, .01), mt, [x, 1.36, -.893], null, false), K.mesh(K.rbox(.86, .05, .03, .01), mt, [x, .64, -.893], null, false));
        for (const z of [-.62, .62]) g.add(K.mesh(new T.PlaneGeometry(1.24, .045).rotateX(-Math.PI / 2), mt, [x, .01, z], null, false));
        g.add(K.mesh(new T.PlaneGeometry(1.2, .1).rotateX(-Math.PI / 2), mt, [x, .053, 0], null, false)); }
      b.build(g);
      const podA = LAB.pod('50 kg'), podB = LAB.pod('50 kg ', { magnet: 1, col: '#ff9d1e' }), plates = [-1, 1].map(S => { const o = new T.Group(), c = K.mesh(K.cyl(.2, .2, .07, 56), K.POLE(1), [S * .575, 0, 0], [0, 0, Math.PI / 2]), l = K.mesh(new T.PlaneGeometry(.24, .24), K.letter('N'), [S * .612, 0, 0], [0, S * Math.PI / 2, 0], false); o.add(c, l, K.mesh(new T.TorusGeometry(.215, .02, 12, 56), M.black(), [S * .56, 0, 0], [0, Math.PI / 2, 0])); o.position.y = .85; podB.add(o); o.p = p => { c.material = K.POLE(p); l.material = K.letter(p > 0 ? 'N' : 'S'); }; return o; }); root.add(podA, podB);
      const bot = LAB.robot(), cr = new T.Group(), cb = new K.Batch(), palm = LAB.palm(), coil = LAB.coil(.17); cb.add(K.rbox(.72, .1, .84, .03), M.shell(0x8d9aa8), [0, .16, 0]).add(K.rbox(.6, .05, .7, .015), M.black(), [0, .1, 0]).add(K.box(.6, .02, .012), M.cyan(1.8), [0, .16, .421], [0, 0, 0], [1, 1, 1], true); cb.build(cr); bot.position.y = .21; cr.add(bot); root.add(cr); palm.position.x = .14; coil.position.x = .289; bot.tool.add(palm, coil);
      const ar = K.force(.05); root.add(ar);
      const s = LAB.timed({
        scene, root, mirror: s0.mirror, res: null, passed: () => got, tmax: 2, cam: { target: [0, .88, 0], dir: [.12, .26, 1], w: 7.6, h: 2.9, wNarrow: 6.6, min: .35, max: 1.25, floor: .5 },
        M: () => MIS[s.P.m], ready: () => (s.M().mag ? s.P.pole : s.P.act) !== null, push: () => s.M().mag ? s.P.pole === s.M().face : !!s.P.act, Fo: () => s.M().ask ? s.P.F : 60, dir: () => (s.push() ? -1 : 1) * s.M().side, moves: () => s.Fo() > s.M().f,
        kin() { const a = (s.Fo() - s.M().f) / m; if (a <= 0 || !s.ready()) return { x: 0, v: 0, on: s.t > 0 && s.t < s.tmax }; const L = D - BUF, t1 = Math.sqrt(2 * L / a), v1 = a * t1, t2 = 2 * BUF / v1; if (s.t <= t1) return { x: a * s.t * s.t / 2, v: a * s.t, on: s.t > 0, end: t1 + t2 }; const u = Math.min(s.t - t1, t2), q = v1 / t2; return { x: L + v1 * u - q * u * u / 2, v: Math.max(0, v1 - q * u), on: false, end: t1 + t2 }; },
        reset() { s.res = null; s.nudge = false; s.restart(); s.tmax = s.moves() && s.ready() ? s.kin().end : 1.8; }, manual() { Object.assign(s.P, FRESH); s.reset(); }, action() { s.P.m = s.P.m % 5 + 1; Object.assign(s.P, FRESH); s.reset(); return 'stop'; },
        onParam(k) { if (k === 'm') { Object.assign(s.P, FRESH); s.reset(); } },
        sync() {
          const q = s.M(), k = s.kin(), x = s.ready() ? s.dir() * k.x : 0, S = q.side; podA.visible = !q.mag; podB.visible = !!q.mag; podA.position.x = podB.position.x = x; plates.forEach((p, i) => p.p((i ? 1 : -1) === S ? q.face || 1 : -(q.face || 1)));
          lit.forEach(l => { l.mt.emissive.setHex(l.S === q.dock ? 0x22e07a : 0x3a5570); l.mt.emissiveIntensity = l.S === q.dock ? 1.5 : .5; });
          const c = q.mag ? .612 + GAP : .767, tl = q.mag ? .289 + .14 * 0 : .14, y = q.mag ? .85 : .98; palm.visible = !q.mag; coil.visible = !!q.mag; coil.setPole(s.P.pole || 1); coil.visible = !!q.mag;
          cr.position.x = x + S * (c + REACH); cr.rotation.y = S > 0 ? Math.PI : 0; bot.pose(REACH - tl, y - .21);
          ar.put([x, 1.42, 0], s.dir() > 0 ? 0 : Math.PI, k.on && s.ready() ? s.Fo() / 90 : 0, s.push()); const P = q.mag ? podB : podA; K.say(P.screen, 'FORCE', k.on && s.ready() ? s.Fo() + ' N' : '0 N', !k.on ? '#7fe3ff' : s.push() ? '#ff6b86' : '#6db8ff');
        },
        clock: () => s.done ? 'finished' : !s.t ? 'ready' : 't = ' + F(s.t) + ' s',
        read() {
          const q = s.M(), k = s.kin(), w = s.push() ? 'push' : 'pull', on = k.on && s.ready(); let vd = ['info', `Mission ${s.P.m}: ${q.n}`, q.q];
          if (s.nudge) vd = ['info', q.mag ? 'Choose a pole first' : 'Choose push or pull first', q.q]; if (s.res) vd = ['rest', `Docked! Mission ${s.P.m} complete`, `A ${w} of ${s.Fo()} N to the ${s.dir() > 0 ? 'right' : 'left'} moved the pod into the green dock${q.mag ? ' without any contact' : ''}.`];
          else if (s.res === false) vd = ['info', 'Not yet', !s.moves() ? `The pod did not move. ${s.Fo()} N is not larger than the ${q.f} N that the brake can hold.` : `That was a ${w}, so the pod moved ${s.push() ? 'away from' : 'towards'} the robot. The green dock is on the other side.`];
          vd[0] = 'equation ' + vd[0]; return { r: { f: on ? `${w === 'push' ? 'Push' : 'Pull'}, ${s.Fo()} N` : '0 N', b: q.f + ' N', r: q.side > 0 ? 'right' : 'left', v: F(s.done ? 0 : k.v, 2) + ' m/s' }, verdict: vd };
        }
      }, () => { s.res = null; if (s.done && s.ready()) { s.res = s.moves() && s.dir() === s.M().dock; if (s.res && LAB.app.mode === 'manual') got.add(s.P.m); } });
      const px = () => podA.position.x;
      s.labels = [{ cls: 'amber', text: () => s.kin().on && s.ready() && s.push() ? `Push ${s.Fo()} N` : '', at: v => v.set(px() + s.dir() * s.Fo() / 180, 1.47, 0), pr: 5 }, { cls: 'cyan', text: () => s.kin().on && s.ready() && !s.push() ? `Pull ${s.Fo()} N` : '', at: v => v.set(px() + s.dir() * s.Fo() / 180, 1.47, 0), pr: 5 }, { text: 'Target dock', at: v => v.set(s.M().dock * D, 1.98, 0), lift: 10, pr: 4 }, { text: 'Robot', at: v => v.set(cr.position.x, 1.35, 0), lift: 14, pr: 3 }, { text: () => s.M().mag ? `Pod face: ${s.M().face > 0 ? 'N' : 'S'}` : '', at: v => v.set(px() + s.M().side * .6, .85, .2), lift: -46, pr: 2 }];
      return s;
    }
  });
})();

/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['pushpull', 'direction', 'measure', 'touch', 'magnets', 'challenge'];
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
    const c = r.verdict[0].startsWith('equation') ? r.verdict[0] : 'equation ' + r.verdict[0]; if (ui.vs.className !== c) ui.vs.className = c; set(ui.vs, r.verdict[1]); set(ui.vt, r.verdict[2]);
    if (r.table) { const key = JSON.stringify(r.table); if (ui.tk !== key) { ui.tk = key; const tb = el('table'), h = el('thead'), hr = el('tr'); r.table.head.forEach(x => { const e = el('th', CLS[x.c] || '', x.t === undefined ? x : x.t); e.scope = 'col'; hr.append(e); }); h.append(hr); const b = el('tbody'); r.table.rows.forEach(w => { const tr = el('tr'); w.forEach((x, i) => { const e = el(i ? 'td' : 'th', '', x); if (!i) e.scope = 'row'; tr.append(e); }); b.append(tr); }); tb.append(h, b); ui.tw.replaceChildren(tb); } }
    if (ui.pips) { const g = s.passed(); [...ui.pips.children].forEach((e, i) => { e.className = g.has(i + 1) ? 'ok' : ''; }); ui.pips.setAttribute('aria-label', g.size + ' of ' + t.pips + ' missions completed'); }
    set($('stateText'), (A.mode === 'auto' ? 'Auto' : 'Manual') + ', ' + (A.playing && !(s.live && s.done) ? 'running' : s.live && (s.done || A.mode === 'manual') ? 'live' : s.done ? 'finished' : s.t > 0 ? 'paused' : 'ready') + (s.clock() === 'ready' ? '' : ' · ' + s.clock()));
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
    if (i === A.i) return; A.i = i; A.tab = LAB.tabs[i];
    [...$('tabs').children].forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    let c = A.cache.find(x => x.i === i);
    if (!c) { const P = {}; A.tab.params.forEach(q => { if (q.def !== undefined) P[q.key] = q.def; }); const sim = A.tab.build(P); sim.P = P; c = { i, sim }; }
    A.cache = A.cache.filter(x => x.i !== i); A.cache.push(c); while (A.cache.length > 3) E.disposeSim(A.cache.shift().sim); // keep at most three scenes in memory
    A.sim = c.sim; A.mode = 'auto'; A.playing = !reduced.matches; buildPanel();
    const n = !!A.sim.views; $('stage').classList.toggle('split', n); $('views').textContent = ''; if (n) A.sim.views.forEach((v, k) => { const d = el('div', v.c); d.append(el('b', CLS[v.c], v.t)); d.style.top = k * 50 + '%'; d.style.height = '50%'; $('views').append(d); });
    set($('note'), A.tab.note || ''); veilOff(); E.setSim(A.sim); scenario(0); E.render(); $('live').textContent = A.tab.title; const tb = $('tab-' + i), nv = $('tabs'); nv.scrollLeft = tb.offsetLeft - (nv.clientWidth - tb.offsetWidth) / 2;
  };

  /* ---------- loop ---------- */
  A.tick = dt => {
    const s = A.sim; if (!s) return;
    if (A.playing && !A.busy) {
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

