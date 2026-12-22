/* Speed and velocity lab. Needs three.js r128 (three.min.js). Includes three.js r128 example add-ons (MIT). */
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
    bloom = new T.UnrealBloomPass(new T.Vector2(64, 64), .16, .45, 1.7);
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

/* ===== models/vehicles ===== */
/* Car and train coach, built to real proportions (metres). Vehicles face +x. */
(function () {
  const K = LAB.kit, S = LAB.sdf, M = K.mat, T = THREE;
  const lowP = S.poly([[-2.06, .3], [-2.1, .55], [-2.05, .88], [-1.75, .97], [.95, .95], [1.62, .83], [1.98, .68], [2.08, .46], [2.02, .24], [-2.0, .24]]);
  const topP = S.poly([[-1.98, .9], [-1.62, 1.33], [-1.15, 1.44], [-.1, 1.46], [.3, 1.41], [1.1, .9]]);
  const w1 = S.poly([[.9, 1.0], [.26, 1.355], [-.17, 1.38], [-.17, 1.0]]), w2 = S.poly([[-.25, 1.0], [-.25, 1.38], [-1.02, 1.36], [-1.36, 1.2], [-1.48, 1.0]]);
  const fr = S.poly([[-.66, 1.0], [-.5, 1.37], [.5, 1.37], [.66, 1.0]]);
  const halfW = (x, y) => .885 - .13 * Math.pow(Math.abs(x) / 2.1, 5) - .1 * Math.pow((y - .6) / .42, 2) * .55;
  const cabin = (x, y, z, inset) => S.smax(topP(x, y) + inset, (Math.abs(z) - (.79 - (y - .92) * .44) + inset) * .92, .1);
  const WB = 1.29, WR = .325;
  const shell = (x, y, z) => {
    const az = Math.abs(z); let d = S.smax(lowP(x, y) - .03, az - halfW(x, y), .11);
    d = S.smin(d, cabin(x, y, z, 0), .035);
    for (const wx of [-WB, WB]) { const r = Math.hypot(x - wx, y - WR); d = S.smin(d, S.smax(S.smax(r - .435, Math.abs(az - .8) - .085, .05), .27 - y, .03), .05); d = S.smax(d, -Math.max(r - .375, .56 - az), .02); }
    return d;
  };
  const car = (x, y, z) => {
    let d = shell(x, y, z); if (y < .5) return d;
    const az = Math.abs(z);
    d = Math.max(d, -Math.max(cabin(x, y, z, .05), .86 - y));
    d = Math.max(d, -S.box(x, y, z, -.28, .8, 0, 1.12, .3, .68, .05));
    d = S.smax(d, -Math.max(Math.min(w1(x, y), w2(x, y)), .5 - az), .02);
    return S.smax(d, -Math.max(fr(z, y), .3 - Math.abs(x + .35)), .02);
  };
  const decal = (lo, hi, reg, out = .007, h = .016) => S.mesh((x, y, z) => S.smax(shell(x, y, z) - out, reg(x, y, z), .012), lo, hi, h);
  const carGeo = () => K.once('car', () => ({
    body: S.mesh(car, [-2.2, .12, -1.0], [2.2, 1.56, 1.0], .03),
    glass: S.mesh((x, y, z) => S.smax(cabin(x, y, z, .018), .95 - y, .01), [-2.05, .85, -.85], [1.2, 1.52, .85], .04),
    head: decal([1.3, .5, -.95], [2.15, .85, .95], (x, y, z) => S.box(x, y, Math.abs(z), 1.86, .655, .66, .32, .045, .15, .03)),
    tail: decal([-2.2, .6, -.95], [-1.6, .98, .95], (x, y, z) => S.box(x, y, Math.abs(z), -2.0, .8, .68, .3, .05, .17, .03)),
    grille: decal([1.6, .25, -.75], [2.2, .62, .75], (x, y, z) => S.box(x, y, z, 2.0, .42, 0, .3, .085, .56, .05)),
    skirt: decal([-1.0, .1, -.95], [1.0, .4, .95], (x, y, z) => S.box(x, y, z, 0, .25, 0, .88, .06, 1, .02), .006, .025),
    seam: (() => { const zAt = (x, y) => { let z = .95; for (let i = 0; i < 30; i++) z -= shell(x, y, z) * .8; return z + .001; }, ln = p => { const q = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 6; k++) { const x = K.lerp(p[i][0], p[i + 1][0], k / 6), y = K.lerp(p[i][1], p[i + 1][1], k / 6); q.push([x, y, zAt(x, y)]); } return K.tube(q, .0045, 60, 5); };
      const rim = (v, at) => { const q = []; v.forEach((p, i) => { const n = v[(i + 1) % v.length], c = Math.max(2, Math.round(Math.hypot(n[0] - p[0], n[1] - p[1]) / .06)); for (let k = 0; k < c; k++) q.push(at(K.lerp(p[0], n[0], k / c), K.lerp(p[1], n[1], k / c))); }); return K.tube(q, .013, 150, 6, true); };
      const xAt = (z, y) => { let x = 1.4; for (let i = 0; i < 40; i++) x -= cabin(x, y, z, 0) * .7; return x; };
      return [rim([[.9, 1.0], [.26, 1.355], [-.17, 1.38], [-.17, 1.0]], (x, y) => [x, y, zAt(x, y) - .006]), rim([[-.25, 1.0], [-.25, 1.38], [-1.02, 1.36], [-1.36, 1.2], [-1.48, 1.0]], (x, y) => [x, y, zAt(x, y) - .006]), rim([[-.66, 1.0], [-.5, 1.37], [.5, 1.37], [.66, 1.0]], (z, y) => [xAt(z, y) - .004, y, z]), ln([[.86, .93], [.82, .5], [.76, .34], [-.2, .34], [-.21, .6], [-.21, .93]]), ln([[-.24, .34], [-.8, .34], [-.98, .6], [-1.2, .75], [-1.32, .93]])]; })()
  }));
  function wheelGeo() {
    return K.once('wheel', () => {
      const tire = K.lathe([[.2, -.09], [.235, -.105], [.29, -.105], [.315, -.092], [.325, -.06], [.325, .06], [.315, .092], [.29, .105], [.235, .105], [.2, .09]], 48); tire.rotateX(Math.PI / 2);
      const rim = K.lathe([[.19, -.085], [.222, -.1], [.218, -.07], [.195, -.03], [.195, .07], [.222, .1], [.19, .085]], 48); rim.rotateX(Math.PI / 2);
      const b = new K.Batch(), sp = K.extrude([[-.028, .03], [.028, .03], [.017, .2], [-.017, .2]], .03, .006);
      for (let i = 0; i < 10; i++) b.add(sp, M.metal(0xc9ced2, .25), [0, 0, .07], [0, 0, i * Math.PI / 5 + (i % 2 ? -.1 : .1)]);
      b.add(rim, M.metal(0xc9ced2, .25)); b.add(tire, M.rubber()); const hub = K.cyl(.05, .055, .05, 24); hub.rotateX(Math.PI / 2); b.add(hub, M.metal(0xc9ced2, .25), [0, 0, .07]);
      const disc = K.cyl(.145, .145, .012, 32); disc.rotateX(Math.PI / 2); b.add(disc, M.metal(0x7d8489, .4), [0, 0, 0]);
      const bk = K.cyl(.19, .19, .02, 32); bk.rotateX(Math.PI / 2); b.add(bk, M.dark(), [0, 0, -.05]);
      return b;
    });
  }
  LAB.car = (color, driver) => {
    const g = new T.Group(), geo = carGeo(), wheels = [], b = new K.Batch();
    g.add(K.mesh(geo.body, M.paint(color)));
    b.add(geo.head, M.glow(0xfff0d0, 1.5)).add(geo.tail, M.glow(0xd01812, .9)).add(geo.grille, M.dark()).add(geo.skirt, M.dark());
    for (const s of [1, -1]) {
      for (const q of geo.seam) b.add(q, M.dark(), [0, 0, 0], s < 0 ? [0, 0, 0] : [0, 0, 0], [1, 1, s]);
      b.add(K.rbox(.15, .11, .17, .04, 3), M.paint(color), [.72, 1.03, s * .93]).add(K.rbox(.05, .03, .14, .01), M.dark(), [.74, .99, s * .84]);
      for (const x of [-.12, -1.08]) b.add(K.rbox(.17, .024, .02, .009), M.metal(0xc9ced2, .25), [x, .8, s * .875]);
      for (const x of [.15, -.85]) { b.add(K.rbox(.46, .14, .46, .05), M.satin(0x2a2e33), [x, .62, s * .34]).add(K.rbox(.13, .56, .44, .05), M.satin(0x2a2e33), [x - .24, .88, s * .34], [0, 0, .16]).add(K.rbox(.08, .15, .24, .035), M.satin(0x2a2e33), [x - .3, 1.24, s * .34]); }
    }
    b.add(K.box(2.3, .05, 1.36), M.dark(), [-.25, .52, 0]).add(K.rbox(.3, .2, 1.34, .06), M.dark(), [.76, .9, 0]);
    b.add(K.box(3.4, .12, 1.1), M.dark(), [0, .24, 0]);
    const st = new T.TorusGeometry(.17, .014, 10, 32); b.add(st, M.dark(), [.5, .97, -.34], [0, Math.PI / 2, 0]);
    b.build(g); g.add(K.mesh(geo.glass, M.glass(0x5d7078, .34), null, null, false));
    if (driver) { const p = driver(); p.sit(.42); p.g.position.set(.1, .15, -.34); p.g.scale.setScalar(.85); p.arms.forEach(a => { a.up.rotation.z = .75; a.fo.rotation.z = .65; }); p.g.traverse(o => { o.castShadow = false; }); g.add(p.g); }
    for (const x of [-WB, WB]) for (const s of [1, -1]) { const w = new T.Group(), i = wheelGeo().build(new T.Group()); if (s < 0) i.rotation.y = Math.PI; w.add(i); w.position.set(x, WR, s * .775); g.add(w); wheels.push(w); }
    return { g, roll: x => wheels.forEach(w => { w.rotation.z = -x / WR; }) };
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

/* ===== models/path-tools ===== */
/* Paths, path ribbons, the displacement arrow, and the park and bench props used in this lab. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  K.PATH = 0xdc143c; K.DISP = 0x0b4fb3;
  /* A path on the ground, resampled at equal steps of arc length. pts: [x, z]. */
  K.path = (pts, step = .05) => {
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = cum[cum.length - 1], raw = d => { let a = 0, b = cum.length - 1; d = K.clamp(d, 0, L); while (b - a > 1) { const m = a + b >> 1; if (cum[m] <= d) a = m; else b = m; } const u = (d - cum[a]) / (cum[b] - cum[a] || 1); return [K.lerp(pts[a][0], pts[b][0], u), K.lerp(pts[a][1], pts[b][1], u)]; };
    const n = Math.max(2, Math.ceil(L / step)), q = []; for (let i = 0; i <= n; i++) q.push(raw(L * i / n));
    return { L, n, pts: q, at: raw, heading: (d, e = .25) => { const a = raw(d - e), b = raw(d + e); return Math.atan2(a[1] - b[1], b[0] - a[0]); } };
  };
  K.spline = (pts, n = 600) => { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], 0, p[1])), false, 'centripetal'); return c.getPoints(n).map(p => [p.x, p.z]); };
  /* Flexible strip or cord with an oval section, for path ribbons and the measuring thread. */
  K.cord = (N, hw, hh, mat) => {
    const S = 8, g = new T.BufferGeometry(), P = new Float32Array((N + 1) * S * 3), Q = new Float32Array(P.length), ix = [];
    for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) { const a = i * S + k, b = i * S + (k + 1) % S; ix.push(a, a + S, b, b, a + S, b + S); }
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Q, 3)); g.setIndex(ix);
    const m = K.mesh(g, mat, null, null, false); m.frustumCulled = false;
    m.set = (pt, n) => {
      for (let i = 0; i <= n; i++) {
        const a = pt(Math.max(0, i - 1)), b = pt(Math.min(n, i + 1)), c = pt(i), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, sx = -(b[2] - a[2]) / l, sz = (b[0] - a[0]) / l;
        for (let k = 0; k < S; k++) { const w = k / S * Math.PI * 2, u = Math.cos(w), v = Math.sin(w), o = (i * S + k) * 3; P[o] = c[0] + sx * u * hw; P[o + 1] = c[1] + v * hh; P[o + 2] = c[2] + sz * u * hw; const nl = Math.hypot(u / hw, v / hh); Q[o] = sx * u / hw / nl; Q[o + 1] = v / hh / nl; Q[o + 2] = sz * u / hw / nl; }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; m.n = n; m.part(1);
    };
    m.part = f => { const c = Math.round(K.clamp(f, 0, 1) * (m.n || 0)); g.setDrawRange(0, c * S * 6); m.visible = c > 0; };
    return m;
  };
  K.ribbon = (color, path, y, hw = .09, max) => { const r = K.cord(max || path.n, hw, .022, M.glow(color, .75)); r.lay = p => r.set(i => [p.pts[i][0], y, p.pts[i][1]], p.n); r.lay(path); return r; };
  /* Straight arrow from the start point to the present position. */
  K.dispArrow = (y, r = .055) => {
    const g = new T.Group(), a = K.arrow(K.DISP, r); g.add(a);
    g.set = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); g.position.set(x0, y, z0); g.rotation.y = L > 1e-6 ? Math.atan2(z0 - z1, x1 - x0) : 0; a.setLen(L); };
    return g;
  };
  K.spot = (color, r = .3) => K.mesh(K.lathe([[r, 0], [r * .96, r * .06], [r * .74, r * .06], [r * .72, 0]], 48), M.glow(color, .8), null, null, false);
  K.compass = (r = .75) => K.mesh(new T.CircleGeometry(r, 48).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x9a9a9a, roughness: .8, map: K.canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#f4f6f9'; g.fillRect(0, 0, w, w); g.translate(128, 128); g.strokeStyle = '#002147'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 120, 0, 7); g.stroke();
    for (let i = 0; i < 4; i++) { g.fillStyle = i ? '#002147' : '#dc143c'; g.beginPath(); g.moveTo(0, -62); g.lineTo(15, 0); g.lineTo(-15, 0); g.fill(); g.rotate(Math.PI / 2); }
    g.font = '700 50px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [['N', 0, -88], ['E', 90, 2], ['S', 0, 91], ['W', -88, 2]].forEach(([t, x, y], i) => { g.fillStyle = i ? '#002147' : '#dc143c'; g.fillText(t, x, y); });
  }) }), null, null, false);
  /* Compass direction in words. e = metres east, n = metres north. */
  LAB.bearing = (e, n) => { if (Math.hypot(e, n) < .005) return 'none (zero)'; const a = Math.round(Math.atan2(Math.abs(n), Math.abs(e)) * 180 / Math.PI), ns = n > 0 ? 'north' : 'south', ew = e > 0 ? 'east' : 'west'; return a === 0 ? ew : a === 90 ? ns : `${a}° ${ns} of ${ew}`; };
  LAB.busStop = (b, x, y, z) => {
    const m = M.satin(0x20344c), f = M.metal(0xb4bbc0, .3);
    for (const s of [-1.1, 1.1]) for (const d of [-.45, .45]) b.add(K.rbox(.07, 2.3, .07, .02), m, [x + s, y + 1.15, z + d]);
    b.add(K.rbox(2.6, .09, 1.3, .035), m, [x, y + 2.34, z]).add(K.rbox(2.62, .03, 1.32, .01), M.satin(0xffc20e), [x, y + 2.28, z]);
    b.add(K.box(2.1, 1.7, .015), M.glass(0xbfe0ea, .2), [x, y + 1.25, z - .45]).add(K.box(.015, 1.7, .82), M.glass(0xbfe0ea, .2), [x + 1.1, y + 1.25, z]);
    b.add(K.rbox(1.6, .06, .34, .02), M.wood(), [x, y + .46, z - .22]); for (const s of [-.6, .6]) b.add(K.rbox(.05, .44, .28, .015), f, [x + s, y + .22, z - .22]);
    b.add(K.cyl(.03, .03, 2.5, 16), f, [x - 1.55, y + 1.25, z + .4]).add(K.rbox(.05, .5, .5, .02), M.satin(0x1f74d6), [x - 1.55, y + 2.45, z + .4], [0, Math.PI / 2, 0]).add(K.rbox(.3, .2, .02, .008), M.satin(0xffffff), [x - 1.55, y + 2.47, z + .43]);
  };
  /* Six-wheeled teaching rover, 0.7 m long, facing +x. */
  LAB.rover = () => {
    const g = new T.Group(), b = new K.Batch(), wh = [], al = M.metal(0xc3c9cd, .28), dk = M.dark();
    b.add(K.rbox(.56, .13, .34, .035, 3), M.paint(0xe8e4da), [0, .235, 0]).add(K.rbox(.5, .05, .3, .015), dk, [0, .165, 0]).add(K.rbox(.12, .09, .28, .025, 3), M.paint(0xd9601f), [.27, .22, 0]);
    b.add(K.rbox(.36, .014, .4, .005), dk, [-.09, .32, 0]); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) b.add(K.rbox(.078, .006, .088, .002), K.once('cell', () => new T.MeshPhysicalMaterial({ color: 0x15356b, roughness: .18, metalness: .5, clearcoat: 1 })), [-.216 + i * .084, .33, -.144 + j * .096]);
    b.add(K.cyl(.016, .02, .3, 20), al, [.17, .44, 0]).add(K.rbox(.085, .085, .19, .022, 3), M.paint(0xe8e4da), [.18, .62, 0]);
    for (const s of [-.05, .05]) { const c = K.cyl(.026, .03, .035, 24); c.rotateZ(Math.PI / 2); b.add(c, dk, [.232, .625, s]).add(new T.SphereGeometry(.019, 16, 12), M.glass(0x6fb7ff, .8), [.244, .625, s]); }
    b.add(K.cyl(.005, .005, .3, 10), al, [-.24, .47, .12]).add(new T.SphereGeometry(.013, 14, 10), M.glow(0xdc143c, 1.2), [-.24, .625, .12]);
    for (const s of [-1, 1]) { b.add(K.tube([[.25, .1, s * .2], [.12, .2, s * .2], [-.02, .19, s * .2], [-.12, .1, s * .2]], .014, 30, 10), al).add(K.tube([[-.02, .19, s * .2], [-.16, .18, s * .2], [-.26, .1, s * .2]], .014, 20, 10), al); b.add(K.rbox(.02, .04, .06, .008), M.glow(0xfff0d0, 1.4), [.327, .235, s * .09]); }
    b.build(g);
    const w = K.once('rwheel', () => { const q = new K.Batch(), t = K.lathe([[.045, -.035], [.085, -.045], [.095, -.03], [.095, .03], [.085, .045], [.045, .035]], 32); t.rotateX(Math.PI / 2); q.add(t, M.rubber()); const h = K.cyl(.055, .055, .06, 24); h.rotateX(Math.PI / 2); q.add(h, al); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; q.add(K.rbox(.014, .012, .084, .003), M.rubber(), [Math.cos(a) * .096, Math.sin(a) * .096, 0], [0, 0, a + Math.PI / 2]); } for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4; q.add(K.cyl(.009, .009, .066, 10).rotateX(Math.PI / 2), dk, [Math.cos(a) * .032, Math.sin(a) * .032, 0]); } return q; });
    for (const x of [-.25, 0, .25]) for (const s of [-1, 1]) { const o = w.build(new T.Group()); o.position.set(x, .1, s * .235); g.add(o); wh.push(o); }
    return { g, roll: d => wh.forEach(o => { o.rotation.z = -d / .1; }) };
  };
})();

/* ===== models/speed-tools ===== */
/* Shared timing helper, speedometer, traffic light and air-track apparatus. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  /* Gives a scene a clock that runs from 0 to s.tmax seconds. */
  LAB.timed = (s, after) => {
    const end = () => { s.done = s.t >= s.tmax - 1e-6; if (after) after(); };
    s.t = 0; s.done = false; s.restart = () => { s.t = 0; s.done = false; };
    s.seek = t => { s.t = t > s.tmax - .05 ? s.tmax : t; end(); }; // the last slider step always reaches the end
    s.step = dt => { s.t = Math.min(s.tmax, s.t + dt); end(); };
    return s;
  };
  /* Speed that changes in straight-line steps. knots: [time, speed]. Distance is the exact area under each step. */
  K.profile = knots => {
    const cum = [0]; for (let i = 1; i < knots.length; i++) cum.push(cum[i - 1] + (knots[i][1] + knots[i - 1][1]) / 2 * (knots[i][0] - knots[i - 1][0]));
    const at = t => { let i = 1; while (i < knots.length - 1 && t > knots[i][0]) i++; const [t0, v0] = knots[i - 1], [t1, v1] = knots[i], h = t1 - t0, u = K.clamp(t - t0, 0, h), a = h ? (v1 - v0) / h : 0; return { v: v0 + a * u, s: cum[i - 1] + v0 * u + a * u * u / 2, trend: Math.sign(a) }; };
    return { at, T: knots[knots.length - 1][0], S: cum[cum.length - 1] };
  };
  /* Free-standing speedometer, 0 to 60 km/h. */
  LAB.speedometer = () => {
    const g = new T.Group(), b = new K.Batch(), R = 1.25, A0 = Math.PI * 7 / 6, SW = Math.PI * 4 / 3, up = 1.95;
    const face = K.canvasTex(512, 512, (c, w) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); c.fillStyle = c.strokeStyle = '#002147'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 46px system-ui,sans-serif';
      for (let i = 0; i <= 60; i += 2) { const a = A0 - SW * i / 60, x = Math.cos(a), y = -Math.sin(a), big = i % 10 === 0; c.lineWidth = big ? 8 : 3; c.beginPath(); c.moveTo(x * 232, y * 232); c.lineTo(x * (big ? 198 : 214), y * (big ? 198 : 214)); c.stroke(); if (big) c.fillText(i, x * 160, y * 160); }
      c.fillStyle = '#63758b'; c.font = '600 40px system-ui,sans-serif'; c.fillText('km/h', 0, 110);
    });
    const ring = K.lathe([[R - .06, 0], [R + .08, 0], [R + .1, .08], [R + .06, .2], [R - .02, .2], [R - .06, .1]], 72); ring.rotateX(Math.PI / 2);
    const back = K.cyl(R, R, .08, 64); back.rotateX(Math.PI / 2);
    b.add(ring, M.metal(0xb9c0c6, .25), [0, up, 0]).add(back, M.satin(0x0a3058), [0, up, .02]).add(K.rbox(.16, .9, .12, .03), M.satin(0x20344c), [0, .42, -.03]).add(K.rbox(1.1, .1, .6, .04), M.satin(0x20344c), [0, .05, 0]); b.build(g);
    g.add(K.mesh(new T.CircleGeometry(R - .03, 64), new T.MeshStandardMaterial({ map: face, color: 0xb0b0b0, roughness: .6 }), [0, up, .075], null, false));
    const nd = new T.Group(), red = M.glow(0xdc143c, .8); nd.add(K.mesh(K.extrude([[-.2, -.05], [.95, -.014], [.95, .014], [-.2, .05]], .03, .004), red, null, null, false)); const cap = K.cyl(.11, .11, .07, 32); cap.rotateX(Math.PI / 2); nd.add(K.mesh(cap, M.dark(), null, null, false)); nd.position.set(0, up, .13); g.add(nd);
    return { g, set: ms => { nd.rotation.z = A0 - SW * K.clamp(ms * 3.6 / 60, 0, 1); } };
  };
  LAB.signal = () => {
    const g = new T.Group(), b = new K.Batch(), m = M.satin(0x20282b); b.add(K.lathe([[0, 0], [.17, 0], [.17, .06], [.06, .12], [.05, 1.9], [0, 1.9]], 24), m).add(K.rbox(.42, 1.12, .3, .06), M.satin(0x15191c), [0, 2.4, 0]);
    const lit = [0xff2a22, 0xffb020, 0x1fd46a].map((c, i) => { const y = 2.75 - i * .35, h = new T.CylinderGeometry(.15, .15, .16, 24, 1, true, Math.PI / 2, Math.PI); h.rotateX(Math.PI / 2); b.add(h, M.dark(), [0, y, .2]); const o = new T.MeshStandardMaterial({ color: new T.Color(c).multiplyScalar(.035), emissive: c, emissiveIntensity: 0, roughness: .35 }); g.add(K.mesh(new T.SphereGeometry(.125, 24, 14), o, [0, y, .13], null, false)); return o; });
    b.build(g); return { g, set: k => lit.forEach((o, i) => { o.emissiveIntensity = i === k ? 2.6 : 0; }) };
  };
  /* Air track with a glider. The track's base is y = 0 and its axis is x. */
  LAB.airTrack = (b, L, y) => {
    const al = M.metal(0x8f999f, .42), beam = K.extrude([[-.045, 0], [.045, 0], [0, .06]], L, .001); beam.rotateY(Math.PI / 2); b.add(beam, al, [0, y, 0]).add(K.rbox(L, .022, .1, .004), M.satin(0x2f4761), [0, y - .01, 0]);
    for (const x of [-L / 2 + .12, 0, L / 2 - .12]) b.add(K.rbox(.05, y - .02, .13, .008), M.satin(0x20344c), [x, (y - .02) / 2, 0]).add(K.rbox(.07, .012, .18, .005), M.dark(), [x, .006, 0]);
    const n = Math.floor(L / .03) - 2, h = new T.InstancedMesh(new T.CylinderGeometry(.0016, .0016, .0012, 8), M.dark(), n * 2), mx = new T.Matrix4(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1);
    for (let i = 0; i < n * 2; i++) { const s = i % 2 ? 1 : -1; h.setMatrixAt(i, mx.compose(new T.Vector3(-L / 2 + .045 + (i >> 1) * .03, y + .03, s * .0231), q.setFromEuler(new T.Euler(s * .927, 0, 0)), one)); } h.frustumCulled = false; return h;
  };
  LAB.glider = () => {
    const g = new T.Group(), b = new K.Batch(), v = K.extrude([[-.0465, .012], [0, .0745], [.0465, .012], [.0405, .009], [0, .063], [-.0405, .009]], .13, .001); v.rotateY(Math.PI / 2);
    b.add(v, M.satin(0x7d0a1c)).add(K.rbox(.03, .012, .03, .003), M.dark(), [0, .078, 0]).add(K.box(.02, .056, .0016), M.matte(0x182c46), [0, .11, 0]); return b.build(g);
  };
  /* Light gate: an arch over the track. The beam crosses the track along z. */
  LAB.gate = (color, y) => {
    const g = new T.Group(), b = new K.Batch(), m = M.satin(0x20344c), h = y + .2; for (const s of [-1, 1]) b.add(K.rbox(.022, h, .016, .004), m, [0, h / 2, s * .098]).add(K.rbox(.034, .034, .022, .006), M.dark(), [0, y + .115, s * .087]).add(K.rbox(.08, .012, .05, .004), m, [0, .006, s * .098]);
    b.add(K.rbox(.03, .022, .212, .006), M.paint(color), [0, h, 0]).add(K.box(.0015, .003, .2), M.glow(color, .8), [0, .003, .2]); b.build(g);
    const r = K.cyl(.0018, .0018, 1, 8); r.rotateX(Math.PI / 2); const bm = K.mesh(r, M.glow(0xff2430, 2), [0, y + .115, 0], null, false); g.add(bm);
    return { g, block: on => { bm.scale.z = on ? .077 : .154; bm.position.z = on ? .0385 : 0; } };
  };
  LAB.timerBox = () => {
    const g = new T.Group(), b = new K.Batch(), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 192; const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding;
    b.add(K.rbox(.4, .19, .13, .012), M.satin(0xe9edf2), [0, .1, 0]).add(K.rbox(.37, .15, .01, .004), M.dark(), [0, .103, .063]); for (const s of [-.14, .14]) b.add(K.cyl(.014, .016, .012, 16), M.dark(), [s, .004, .03]); b.build(g);
    g.add(K.mesh(new T.PlaneGeometry(.35, .131), new T.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: tx, roughness: .5 }), [0, .103, .0688], null, false)); let last = '';
    return { g, set: s => { if (s === last) return; last = s; x.fillStyle = '#06131f'; x.fillRect(0, 0, 512, 192); x.fillStyle = '#ffc20e'; x.font = '700 128px ui-monospace,Menlo,Consolas,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 256, 102); tx.needsUpdate = true; } };
  };
})();

/* ===== tabs/1-speed ===== */
/* Tab 1: three movers with steady speeds. Compare them over the same distance, or for the same time. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, X0 = -6, D = 12, TM = 3, VR = 1, Z = [-2.35, -.55, 1.7];
  LAB.tabs.push({
    nav: 'Speed', title: 'What is speed?', table: true, tableTitle: 'Race record', hold: 3,
    explain: 'Speed tells you how much distance an object covers in each unit of time. A faster object covers the same distance in less time, or a longer distance in the same time.',
    params: [
      { key: 'mode', type: 'choice', label: 'Compare over', def: 'd', physical: true, options: [{ v: 'd', label: 'Same distance' }, { v: 't', label: 'Same time' }] },
      { key: 'v1', type: 'range', label: 'Speed of student', min: 1, max: 3, step: .5, unit: 'm/s', def: 1.5, physical: true },
      { key: 'v2', type: 'range', label: 'Speed of car', min: 2, max: 4, step: .5, unit: 'm/s', def: 4, physical: true },
      { key: 'time', type: 'time', label: 'Time (drag to scrub)', min: 0, max: 12, step: .05, dec: 2, unit: 's' }
    ],
    reads: [{ k: 'a', label: 'Rover' }, { k: 'b', label: 'Student' }, { k: 'c', label: 'Car' }, { k: 'k', label: 'Car speed in km/h', c: 'amber' }],
    steps: ['Press Start. All three move 12 m. Who needs the least time?', 'Choose Same time. Who covers the most distance in 3 s?', 'In the record, divide each distance by its time.', 'Give the student and the car the same speed. What do you see?'],
    remember: ['Speed = distance ÷ time.', 'The SI unit of speed is metre per second (m/s).', '1 m/s = 3.6 km/h.', 'Speed has size only. It does not tell you the direction.'],
    auto: [
      { set: { mode: 'd', v1: 1.5, v2: 4 }, say: 'Same distance, 12 m: the fastest takes the least time.' },
      { set: { mode: 't', v1: 1.5, v2: 4 }, say: 'Same time, 3 s: the fastest covers the most distance.' },
      { set: { mode: 'd', v1: 3, v2: 3 }, say: 'Equal speeds: the student and the car stay level.' }
    ],
    note: 'Each speed is steady. Starting and stopping are not shown.',
    build() {
      const { scene, root } = LAB.engine.stage(23), b = new K.Batch();
      LAB.plinth(b, 19.6, 9.4, -.16, -.4, .6); b.add(K.rbox(19.4, .1, 2, .02), M.grass(), [0, -.1, -4.05]).add(K.rbox(19.4, .14, 7.2, .02), M.asphalt(), [0, -.08, .65]);
      for (const z of [-3.05, -1.45, .4, 3]) b.add(K.box(19.2, .006, .07), M.satin(0xdfe3e6), [0, -.006, z]);
      for (const x of [X0, X0 + D]) b.add(K.box(.12, .008, 6), M.glow(x < 0 ? 0xffc20e : 0xffffff, .7), [x, -.004, -.02]);
      LAB.bench(b, -4, -.05, -3.9); LAB.bench(b, 3, -.05, -3.9); b.build(root); root.add(LAB.trees([[-7.6, -.05, -4.2, .85], [-1, -.05, -4.3, .8], [7.4, -.05, -4.2, .9]], 9));
      const sc = K.scale(9, '#0a3058', { h: .5, every: 1, zero: X0 });
      sc.position.set(0, .01, 3.72); root.add(sc);
      const rv = LAB.rover(), st = LAB.cast.student(), car = LAB.car(0xd9601f, LAB.cast.friend), g = [rv.g, st.g, car.g]; rv.g.scale.setScalar(1.3); g.forEach((o, i) => { o.position.z = Z[i]; root.add(o); });
      const line = z => K.path([[X0, z], [X0 + D, z]], .05), rib = Z.map((z, i) => { const r = K.ribbon(K.PATH, line(z + [.55, .5, 1.05][i]), .02, .06); root.add(r); return r; }); let pd = 0;
      const s = LAB.timed({
        scene, root, tmax: 12, cam: { target: [0, .6, -.3], dir: [0, .62, 1], w: 21.4, h: 9.4, min: .28, max: 1.35, floor: 0, wNarrow: 19 },
        v: () => [VR, s.P.v1, s.P.v2],
        reset() { s.tmax = s.P.mode === 'd' ? D / Math.min(...s.v()) : TM; s.restart(); },
        tm: i => s.P.mode === 'd' ? Math.min(s.t, D / s.v()[i]) : s.t, d: i => s.v()[i] * s.tm(i), fin: i => s.P.mode === 'd' ? s.t >= D / s.v()[i] - 1e-6 : s.done,
        sync() { const d = [0, 1, 2].map(s.d); g.forEach((o, i) => { o.position.x = X0 + d[i]; rib[i].part(d[i] / D); }); rv.roll(d[0] / 1.3); car.roll(d[2]); const m = s.t > 0 && !s.fin(1); st.walk(m ? Math.abs(d[1] - pd) : 0, m ? s.P.v1 : 0); pd = d[1]; },
        clock: () => 't = ' + F(s.t) + ' s',
        read() {
          const N = ['Rover', 'Student', 'Car'], v = s.v(), same = s.P.mode === 'd', tie = v[1] === v[2], top = tie ? 'The student and the car' : v[1] > v[2] ? 'The student' : 'The car';
          const vd = s.t < .02 ? ['info', 'Ready', same ? 'All three will move 12 m, from the yellow line to the white line.' : 'All three will move for 3 s.'] : !s.done ? ['info', 'Speed = distance ÷ time', `Each second, the rover moves ${F(v[0])} m, the student ${F(v[1])} m and the car ${F(v[2])} m.`]
            : same ? ['info', 'Same distance: less time means faster', `${top} covered 12 m in ${F(D / Math.max(v[1], v[2]))} s. The rover needed ${F(D)} s.`] : ['info', 'Same time: more distance means faster', `In 3 s, ${top.toLowerCase()} covered ${F(TM * Math.max(v[1], v[2]))} m. The rover covered ${F(TM)} m.`];
          return { r: { a: F(v[0]) + ' m/s', b: F(v[1]) + ' m/s', c: F(v[2]) + ' m/s', k: F(v[2] * 3.6) + ' km/h' }, verdict: vd,
            table: { head: ['Mover', { t: 'Distance', c: 'amber' }, 'Time', { t: 'Speed', c: 'amber' }], rows: N.map((n, i) => s.fin(i) ? [n, F(s.d(i)) + ' m', F(s.tm(i)) + ' s', F(s.d(i) / s.tm(i)) + ' m/s'] : [n, '…', '…', '…']) } };
        }
      });
      const at = (i, y) => v => v.set(g[i].position.x, y, Z[i]);
      s.labels = [['Rover', 1.0], ['Student', 1.8], ['Car', 1.5]].map(([n, y], i) => ({ text: () => n + ' ' + F(s.d(i)) + ' m', at: at(i, y), pr: 3 - i })).concat([{ text: 'Start, 0 m', at: v => v.set(X0, 0, 2.95), lift: 14, pr: 0, show: () => s.d(2) > 4.4 }, { text: '12 m', at: v => v.set(X0 + D, 0, -3.02), lift: 14, pr: 0 }]);
      return s;
    }
  });
})();

/* ===== tabs/2-velocity ===== */
/* Tab 2: two rovers. Velocity is the same only when speed and direction are both the same. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, VA = .6, TM = 4, CX = 4.35, R = 3.95, RT = 1.5, Q = Math.PI / 4, AL = 2.4;
  const DIR = { E: [0, 'east'], NE: [1, 'north-east'], N: [2, 'north'], NW: [3, 'north-west'], W: [4, 'west'], SW: [5, 'south-west'], S: [6, 'south'], SE: [7, 'south-east'] };
  LAB.tabs.push({
    nav: 'Velocity', title: 'Velocity has a direction', table: true, tableTitle: 'Compare the rovers', hold: 3,
    explain: 'Velocity is speed in a given direction. Rover A always moves at 0.6 m/s east. Choose the speed and direction of rover B, then decide if the two velocities are the same.',
    params: [
      { key: 'v', type: 'range', label: 'Speed of rover B', min: .2, max: .8, step: .1, unit: 'm/s', def: .6, physical: true },
      { key: 'dir', type: 'choice', label: 'Direction of rover B', def: 'W', physical: true, options: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].map(v => ({ v, label: v })).concat({ v: 'turn', label: 'Keep turning' }) },
      { key: 'time', type: 'time', label: 'Time (drag to scrub)', min: 0, max: TM, step: .05, dec: 2, unit: 's' }
    ],
    reads: [{ k: 'sa', label: 'Speed of A', c: 'amber' }, { k: 'va', label: 'Velocity of A', c: 'cyan' }, { k: 'sb', label: 'Speed of B', c: 'amber' }, { k: 'vb', label: 'Velocity of B', c: 'cyan' }],
    steps: ['Press Start. Compare the blue velocity arrows.', 'Turn rover B to another direction. What changes: speed or velocity?', 'Give both rovers the same velocity. What two things must match?', 'Choose Keep turning. Watch the length and the direction of the arrow.'],
    remember: ['Velocity = displacement ÷ time. Its SI unit is also m/s.', 'Velocity needs a size and a direction, such as 0.6 m/s east.', 'If the direction changes, the velocity changes, even at a steady speed.'],
    auto: [
      { set: { v: .6, dir: 'W' }, say: 'Same speed, opposite directions: the velocities are different.' },
      { set: { v: .6, dir: 'E' }, say: 'Same speed and same direction: the velocities are equal.' },
      { set: { v: .3, dir: 'E' }, say: 'Same direction, but B is slower: the velocities are different.' },
      { set: { v: .6, dir: 'turn' }, say: 'Steady speed on a curve: the velocity keeps changing direction.' }
    ],
    note: 'A longer blue arrow means a greater speed.',
    build() {
      const { scene, root } = LAB.engine.stage(21), b = new K.Batch();
      LAB.plinth(b, 17.8, 9.2, -.1, 0, .6); b.add(K.rbox(17.6, .08, 9, .02), M.satin(0x24405f), [0, -.07, 0]);
      for (const s of [-1, 1]) { b.add(K.cyl(R, R, .06, 96), M.concrete(0xaab4be), [s * CX, -.03, 0]).add(K.lathe([[R - .1, 0], [R - .1, .012], [R, .012], [R, 0]], 96), M.glow(s < 0 ? 0xffc20e : 0xffffff, .6), [s * CX, 0, 0]); for (let r = 1; r < 4; r++) b.add(K.lathe([[r - .012, 0], [r - .012, .004], [r + .012, .004], [r + .012, 0]], 96), M.satin(0x6d7c8c), [s * CX, 0, 0]); }
      b.build(root); const rose = K.compass(.8); rose.position.set(0, .0, 3.45); root.add(rose);
      const P0 = K.path([[0, 0], [1, 0]]), U = [-CX, CX].map(cx => { const r = LAB.rover(), rb = K.ribbon(K.PATH, P0, .025, .07, 120), ar = K.dispArrow(.42, .06), sp = K.spot(0xffc20e, .3); r.g.scale.setScalar(1.3); sp.position.set(cx, .005, 0); root.add(r.g, rb, ar, sp); return { r, rb, ar, cx }; });
      const s = LAB.timed({
        scene, root, tmax: TM, cam: { target: [0, .2, 0], dir: [0, 1.0, 1], w: 19.8, h: 9.6, min: .28, max: 1.35, floor: 0, wNarrow: 18 },
        /* position (east, north) and heading of a rover t seconds after the start */
        go(i, t) { const v = i ? s.P.v : VA, d = v * t; if (i && s.P.dir === 'turn') { const a = d / RT; return { x: RT * Math.sin(a), n: RT * (1 - Math.cos(a)), h: a, d, v }; } const a = i ? DIR[s.P.dir][0] * Q : 0; return { x: Math.cos(a) * d, n: Math.sin(a) * d, h: a, d, v }; },
        reset() { s.restart(); U.forEach((u, i) => { const p = []; for (let k = 0; k <= 80; k++) { const g = s.go(i, TM * k / 80); p.push([u.cx + g.x, -g.n]); } u.rb.lay(K.path(p)); }); },
        sync() { U.forEach((u, i) => { const g = s.go(i, s.t), x = u.cx + g.x, z = -g.n, c = Math.cos(g.h), n = Math.sin(g.h); u.r.g.position.set(x, 0, z); u.r.g.rotation.y = g.h; u.r.roll(g.d / 1.3); u.rb.part(s.t / TM); u.ar.set(x + c * .5, z - n * .5, x + c * (.5 + g.v * AL), z - n * (.5 + g.v * AL)); }); },
        dir() { if (s.P.dir !== 'turn') return DIR[s.P.dir][1]; const h = s.go(1, s.t).h; return LAB.bearing(Math.cos(h), Math.sin(h)); },
        clock: () => 't = ' + F(s.t) + ' s',
        read() {
          const v = s.P.v, tn = s.P.dir === 'turn', sv = Math.abs(v - VA) < .001, sd = s.P.dir === 'E', g = s.go(1, s.t), sp = F(v) + ' m/s';
          const vd = tn ? ['info', 'Steady speed, changing velocity', `The arrow of B keeps its length because its speed stays ${sp}. Its direction changes, so its velocity changes.`] : sv && sd ? ['rest', 'Same velocity', 'A and B have the same speed and the same direction.'] : sv ? ['info', 'Same speed, different velocities', `Both rovers move at ${sp}, but A goes east and B goes ${DIR[s.P.dir][1]}.`] : sd ? ['info', 'Same direction, different velocities', `Both rovers go east, but their speeds are ${F(VA)} m/s and ${sp}.`] : ['info', 'Different velocities', 'The speeds and the directions are both different.'];
          return { r: { sa: F(VA) + ' m/s', va: F(VA) + ' m/s east', sb: sp, vb: sp + ' ' + s.dir() }, verdict: vd,
            table: { head: ['Rover', { t: 'Distance', c: 'amber' }, { t: 'Displacement', c: 'cyan' }], rows: [['A', F(VA * s.t) + ' m', F(VA * s.t) + ' m ' + (s.t > .1 ? 'east' : '')], ['B', F(g.d) + ' m', F(Math.hypot(g.x, g.n)) + ' m ' + (s.t > .1 ? tn ? LAB.bearing(g.x, g.n) : s.dir() : '')]] } };
        }
      });
      const up = i => i && Math.sin(s.go(1, s.t).h) > .3; // the label moves below the rover when the arrow points north
      const lab = i => ({ cls: 'cyan', text: () => (i ? 'B: ' : 'A: ') + F(i ? s.P.v : VA) + ' m/s ' + (i ? s.dir() : 'east'), at: v => { const p = U[i].r.g.position; v.set(p.x, up(i) ? 0 : .95, p.z + (up(i) ? .4 : 0)); }, get lift() { return up(i) ? -34 : 14; }, pr: 4 - i });
      s.labels = [lab(0), lab(1)];
      return s;
    }
  });
})();

/* ===== tabs/3-measure ===== */
/* Tab 3: air track and two light gates. The timer runs while the card travels from gate 1 to gate 2. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, X0 = -.8, G1 = -.6, XE = .79, TR = .25, Y = .07, W = .02;
  const PUSH = { gentle: .25, medium: .5, firm: 1 };
  LAB.tabs.push({
    nav: 'Measure', title: 'Measure a speed', table: true, tableTitle: 'Trial record', startLabel: 'Push glider', hold: 3,
    explain: 'A glider floats on a thin layer of air, so friction is very small and its speed stays steady. Its card starts the timer at gate 1 and stops it at gate 2.',
    params: [
      { key: 'd', type: 'range', label: 'Distance between gates', min: .4, max: 1.2, step: .1, dec: 2, unit: 'm', def: 1, physical: true },
      { key: 'p', type: 'choice', label: 'Push', def: 'medium', physical: true, options: [{ v: 'gentle', label: 'Gentle' }, { v: 'medium', label: 'Medium' }, { v: 'firm', label: 'Firm' }] },
      { key: 'time', type: 'time', label: 'Step through the trial', min: 0, max: 7, step: .01, dec: 2, unit: 's' }
    ],
    reads: [{ k: 'd', label: 'Distance, d', c: 'amber' }, { k: 't', label: 'Timer reading, t' }, { k: 'v', label: 'Speed, d ÷ t', c: 'amber' }, { k: 'g', label: 'Card is' }],
    steps: ['Set the distance between the gates and choose a push.', 'Press Push glider and read the timer.', 'Work out distance ÷ time. Then check the live reading.', 'Change only the distance. Does the speed change?', 'Change only the push. What happens to the time?'],
    remember: ['To find a speed, measure a distance and a time.', 'Speed = distance ÷ time.', 'At a steady speed, twice the distance takes twice the time.'],
    auto: [
      { set: { d: 1, p: 'medium' }, say: '1.00 m in 2.00 s gives a speed of 0.50 m/s.' },
      { set: { d: .5, p: 'medium' }, say: 'Half the distance takes half the time. The speed is the same.' },
      { set: { d: 1, p: 'gentle' }, say: 'A gentle push: the same 1.00 m takes longer, so the speed is lower.' }
    ],
    note: 'Ideal track: no friction. Each push gives the same speed every time.',
    build() {
      const { scene, root } = LAB.engine.stage(2.9), b = new K.Batch();
      b.add(K.rbox(2.3, .05, .9, .012), M.wood(), [0, -.025, 0]).add(K.rbox(2.24, .08, .84, .01), M.satin(0x0a3058), [0, -.09, 0]).add(K.box(2.1, .004, .003), M.glow(0xffc20e, .9), [0, -.075, .421], [0, 0, 0], [1, 1, 1], true);
      root.add(LAB.airTrack(b, 1.9, Y));
      // launcher, soft stop, air pump and hose
      b.add(K.rbox(.03, .16, .06, .006), M.satin(0x20344c), [-.94, Y + .05, 0]).add(K.rbox(.03, .13, .06, .006), M.satin(0x20344c), [.94, Y + .04, 0]).add(K.rbox(.045, .035, .04, .012), M.matte(0xe08a00), [.905, Y + .055, 0]);
      for (const x of [-.24, .04]) b.add(K.cyl(.009, .009, .21, 16), M.metal(), [x, .1, -.3]); b.add(K.rbox(.36, .014, .13, .005), M.satin(0x20344c), [-.1, .007, -.3]);
      b.add(K.rbox(.26, .17, .2, .03, 3), M.paint(0x1f5fa8), [-.86, .087, -.29]).add(K.cyl(.05, .05, .02, 32), M.dark(), [-.86, .175, -.29]).add(K.tube([[-.98, .07, -.22], [-1.06, .07, -.12], [-1.03, Y + .02, 0], [-.94, Y + .02, 0]], .016, 40, 12, false, .5), M.satin(0x3a4450)); b.build(root);
      const rt = K.canvasTex(2048, 110, (g, w, h) => { g.fillStyle = '#f3dfae'; g.fillRect(0, 0, w, h); g.fillStyle = '#182c46'; g.font = '700 46px system-ui,sans-serif'; g.textAlign = 'center'; const px = w / 1.32; for (let i = 0; i <= 120; i++) { const x = (.06 + i / 100) * px, k = i % 10 === 0 ? 44 : i % 5 ? 18 : 30; g.fillRect(x - 1.5, 0, i % 10 ? 2 : 4, k); if (i % 10 === 0) g.fillText((i / 100).toFixed(1), x, 94); } });
      root.add(K.mesh(new T.PlaneGeometry(1.32, .07).rotateX(-Math.PI / 2 + .25), new T.MeshStandardMaterial({ map: rt, color: 0xa8a8a8, roughness: .5 }), [G1 - .06 + .66, .012, .3], null, false));
      const gl = LAB.glider(), a = LAB.gate(0x2e9e5b, Y), z = LAB.gate(0x1f74d6, Y), box = LAB.timerBox(), pl = K.mesh(K.cyl(.008, .008, .12, 16).rotateZ(Math.PI / 2), M.metal(), [0, Y + .068, 0]), span = K.dim(K.PATH, .003, .03); gl.position.y = Y; a.g.position.x = G1; box.g.position.set(-.1, .2, -.3); span.position.set(0, .012, .22); root.add(gl, a.g, z.g, box.g, pl, span);
      const s = LAB.timed({
        scene, root, tmax: 7, log: [], logged: false, cam: { target: [0, .13, 0], dir: [0, .55, 1], w: 2.5, h: 1.06, min: .25, max: 1.35, floor: -.05, wNarrow: 2.15 },
        v: () => PUSH[s.P.p],
        reset() { const v = s.v(), t = x => TR / 2 + (x - X0) / v; s.t1 = t(G1); s.t2 = t(G1 + s.P.d); s.tmax = t(XE); s.logged = false; s.restart(); z.g.position.x = G1 + s.P.d; span.set(G1, G1 + s.P.d); },
        clear() { s.log = []; }, manual() { s.log = []; },
        x() { const v = s.v(); return X0 + (s.t < TR ? v * s.t * s.t / (2 * TR) : v * (s.t - TR / 2)); }, // position of the front edge of the card
        timer: () => Math.round(K.clamp(s.t - s.t1, 0, s.t2 - s.t1) * 100) / 100, end: () => s.t >= s.t2 - 1e-9,
        sync() { const x = s.x(), v = s.v(); gl.position.x = x - W / 2; const cut = g => x >= g - 1e-9 && x - W <= g; a.block(cut(G1)); z.block(cut(G1 + s.P.d)); box.set(s.timer().toFixed(2) + ' s'); pl.position.x = X0 - W / 2 - .065 - .06 + Math.min(x - X0, v * TR / 2); },
        clock: () => s.t === 0 ? 'timer 0.00 s' : s.t < s.t1 ? 'before gate 1' : s.end() ? 'timer stopped' : 'timer running',
        read() {
          const d = s.P.d, t = s.timer(), e = s.end(), V = F(d / (s.end() ? t : 1), 2) + ' m/s', T2 = F(t, 2) + ' s', D = F(d, 2) + ' m';
          return { r: { d: D, t: T2, v: e ? V : '…', g: s.t === 0 ? 'ready' : s.t < s.t1 ? 'before gate 1' : e ? 'past gate 2' : 'between the gates' },
            verdict: s.t === 0 ? ['info', 'Ready', 'The timer is set to zero and both light beams are on.'] : s.t < s.t1 ? ['info', 'Moving to gate 1', 'The timer starts when the front of the card cuts the first beam.'] : !e ? ['info', 'Timing', 'The timer stops when the front of the card cuts the second beam.'] : ['info', `${D} ÷ ${T2} = ${V}`, 'The timer measured how long the glider took to travel from gate 1 to gate 2.'],
            table: { head: ['Push', { t: 'Distance', c: 'amber' }, 'Time', { t: 'Speed', c: 'amber' }], rows: s.log.length ? s.log : [['No trials yet', '', '', '']] } };
        }
      }, () => { if (s.end() && !s.logged) { s.logged = true; const t = s.timer(), r = [s.P.p[0].toUpperCase() + s.P.p.slice(1), F(s.P.d, 2) + ' m', F(t, 2) + ' s', F(s.P.d / t, 2) + ' m/s'], k = r.join(); s.log = s.log.filter(q => q.join() !== k); s.log.unshift(r); s.log.length = Math.min(6, s.log.length); } });
      s.labels = [{ text: 'Glider', at: v => v.set(gl.position.x, Y, .05), lift: -34, pr: 2 }, { text: 'Gate 1', at: v => v.set(G1, Y + .21, 0), pr: 3 }, { text: 'Gate 2', at: v => v.set(G1 + s.P.d, Y + .21, 0), pr: 3 }, { text: 'Timer', at: v => v.set(-.1, .4, -.3), lift: 6, pr: 1 }, { text: 'Air pump', at: v => v.set(-.86, .18, -.29), pr: 0 }, { text: 'Air track', at: v => v.set(.82, Y, .05), lift: -34, pr: 0, show: () => s.t < s.t2 }, { cls: 'amber', text: () => 'd = ' + F(s.P.d, 2) + ' m', at: v => v.set(G1 + s.P.d / 2, .012, .34), lift: -30, pr: 4 }];
      return s;
    }
  });
})();

/* ===== tabs/4-average ===== */
/* Tab 4: a 200 m drive with a stop. The speedometer shows the speed at each moment; average speed uses the whole trip. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, H = 100, RP = 4, SC = 13 / 200, X0 = -6.5, FAST = 4;
  LAB.tabs.push({
    nav: 'Average speed', title: 'Average speed of a trip', table: true, tableTitle: 'Trip record', hold: 3.5,
    explain: 'A car drives 200 m through a town. Its speed changes on the way. The speedometer shows the speed at this moment. Average speed describes the whole trip with one value.',
    params: [
      { key: 'v1', type: 'range', label: 'Cruising speed, first 100 m', min: 5, max: 15, step: 1, dec: 0, unit: 'm/s', def: 10, physical: true },
      { key: 'w', type: 'range', label: 'Wait at the traffic light', min: 0, max: 20, step: 2, dec: 0, unit: 's', def: 10, physical: true },
      { key: 'v2', type: 'range', label: 'Cruising speed, last 100 m', min: 5, max: 15, step: 1, dec: 0, unit: 'm/s', def: 5, physical: true },
      { key: 'time', type: 'time', label: 'Time (drag to scrub)', min: 0, max: 68, step: .1, unit: 's' }
    ],
    reads: [{ k: 'v', label: 'Speed at this moment', c: 'amber' }, { k: 'a', label: 'Average speed so far', c: 'amber' }, { k: 's', label: 'Total distance' }, { k: 't', label: 'Total time' }],
    steps: ['Press Start. Compare the needle with the average speed so far.', 'Watch both values while the car waits. Which one keeps falling?', 'Set the wait to 0 s. How does the average change?', 'Try 5 m/s then 15 m/s with no wait. Is the average 10 m/s?'],
    remember: ['Average speed = total distance ÷ total time.', 'Time spent waiting counts in the total time.', 'Steady speed means equal distances in equal times. Most real trips are not steady.'],
    auto: [
      { set: { v1: 10, w: 10, v2: 5 }, say: 'The needle changes all the time. Average speed uses the whole trip.' },
      { set: { v1: 10, w: 0, v2: 10 }, say: 'Without the wait, the same 200 m takes less time.' },
      { set: { v1: 5, w: 0, v2: 15 }, say: 'The average is below 10 m/s, because the slow part lasts longer.' }
    ],
    note: 'Not to scale: the car is drawn larger than the road. Playback is 4 times faster.',
    build() {
      const { scene, root } = LAB.engine.stage(21), b = new K.Batch(), XM = X0 + H * SC;
      LAB.plinth(b, 18.6, 8.6, -.16, -.4, .6); b.add(K.rbox(18.4, .1, 4.4, .02), M.grass(), [0, -.09, -2.45]).add(K.rbox(18.4, .1, 2.7, .02), M.asphalt(), [0, -.13, 1.1]).add(K.rbox(18.4, .12, 1.35, .02), M.concrete(), [0, -.08, 3.15]).add(K.rbox(18.4, .12, .16, .02), M.concrete(0xa9aaa6), [0, -.08, -.28]);
      for (let i = 0; i < 11; i++) b.add(K.box(.9, .006, .08), M.satin(0xdfe3e6), [-8.4 + i * 1.68, -.076, .55]);
      for (const x of [X0, X0 + 2 * H * SC]) b.add(K.box(.1, .006, 2.5), M.glow(x < 0 ? 0xffc20e : 0xffffff, .7), [x, -.075, 1.1]); b.add(K.box(.16, .006, 1.7), M.satin(0xffffff), [XM + 2.3, -.075, 1.5]);
      LAB.house(b, 6.1, -.05, -3); LAB.lamp(b, 3.2, -.04, -.7, 1, 2.9); LAB.lamp(b, -7.9, -.04, -.7, 1, 2.9); b.build(root); root.add(LAB.trees([[-7.2, -.05, -3.6, .85], [-1.4, -.05, -3.8, .9], [1.6, -.05, -3.7, .8]], 9));
      // distance scale in road metres
      const tx = K.canvasTex(3600, 100, (g, w, h) => { const px = w / 18; g.fillStyle = '#0a3058'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 4); g.font = '600 50px system-ui,sans-serif'; g.textAlign = 'center'; for (let m = 0; m <= 200; m += 10) { const x = (9 + X0 + m * SC) * px; g.fillRect(x - 2, 0, 4, m % 20 ? 20 : 36); if (m % 20 === 0) g.fillText(m, x, 90); } });
      root.add(K.mesh(new T.PlaneGeometry(18, .5).translate(0, .25, 0).rotateX(-.75), new T.MeshStandardMaterial({ map: tx, color: 0xa8a8a8, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .12, roughness: .8 }), [0, -.01, 3.5], null, false));
      const car = LAB.car(0x1f5fa8, LAB.cast.walker), dial = LAB.speedometer(), sig = LAB.signal(), rib = K.ribbon(K.PATH, K.path([[X0, 2.42], [X0 + 200 * SC, 2.42]]), -.05, .06); car.g.position.set(X0, -.08, 1.35); dial.g.position.set(-4.4, -.04, -1.7); sig.g.position.set(XM + 2.4, -.04, -.75); root.add(car.g, dial.g, sig.g, rib);
      let pf;
      const s = LAB.timed({
        scene, root, tmax: 40, rate: () => FAST, cam: { target: [0, .9, -.2], dir: [0, .5, 1], w: 20.2, h: 8.6, min: .28, max: 1.35, floor: 0, wNarrow: 18 },
        reset() {
          const { v1, w, v2 } = s.P, k = [[0, 0], [RP, v1]]; let t = RP;
          if (w) { t += H / v1 - RP; k.push([t, v1]); t += RP; k.push([t, 0]); s.T1 = t; t += w; k.push([t, 0]); s.T2 = t; t += RP; k.push([t, v2]); t += H / v2 - RP; k.push([t, v2]); t += RP; k.push([t, 0]); }
          else { t += H / v1 - RP / 2; k.push([t, v1]); s.T1 = s.T2 = t; t += RP; k.push([t, v2]); t += (H - (v1 + 2 * v2) * RP / 2) / v2; k.push([t, v2]); t += RP; k.push([t, 0]); }
          pf = K.profile(k); s.tmax = pf.T; s.restart();
        },
        now: () => s.done ? { v: 0, s: 2 * H, trend: 0 } : pf.at(s.t), S: () => pf.S,
        sync() { const q = s.now(); car.g.position.x = X0 + q.s * SC; car.roll(q.s * SC); dial.set(q.v); rib.part(q.s / 200); sig.set(s.P.w && s.t < s.T2 - .05 ? 0 : 2); },
        clock: () => 't = ' + F(s.t) + ' s',
        read() {
          const q = s.now(), av = s.t > .05 ? q.s / s.t : 0, e = s.done, w = s.P.w, d1 = s.t >= s.T1 - 1e-6, d2 = s.t >= s.T2 - 1e-6, A = 2 * H / s.tmax, mid = (s.P.v1 + s.P.v2) / 2, row = (n, ok, d, t) => ok ? [n, d + ' m', F(t) + ' s', F(t ? d / t : 0) + ' m/s'] : [n, '…', '…', '…'];
          const vd = s.t < .02 ? ['info', 'Ready', 'The car starts from rest at 0 m and stops at 200 m.'] : e ? ['info', `200 m ÷ ${F(s.tmax)} s = ${F(A)} m/s`, w ? `The ${w} s wait added time but no distance, so it lowered the average speed.` : s.P.v1 === s.P.v2 ? 'The average is a little below the cruising speed, because the car also had to speed up and slow down.' : `This is less than ${F(mid)} m/s, the middle of the two cruising speeds. The slower part takes more time.`]
            : q.trend > 0 ? ['info', 'Speeding up', 'The speed at this moment is increasing.'] : q.trend < 0 ? ['info', 'Slowing down', 'The speed at this moment is decreasing.'] : q.v < .01 ? ['info', 'Waiting: speed is 0 m/s', 'The distance stays the same while the time grows, so the average speed falls.'] : ['info', 'Steady speed', `The car covers ${F(q.v)} m in every second.`];
          return { r: { v: F(q.v) + ' m/s', a: s.t > .05 ? F(av) + ' m/s' : '…', s: F(q.s) + ' m', t: F(s.t) + ' s' }, verdict: vd,
            table: { head: ['Part', 'Distance', 'Time', { t: 'Average speed', c: 'amber' }], rows: [row('First half', d1, H, s.T1), ...(w ? [row('Waiting', d2, 0, w)] : []), row('Second half', e, H, s.tmax - s.T2), row('Whole trip', e, 2 * H, s.tmax)] } };
        }
      });
      s.labels = [{ cls: 'amber', text: () => 'Now ' + F(s.now().v) + ' m/s', at: v => v.set(car.g.position.x, 1.4, 1.35), pr: 4 }, { text: 'Speedometer', at: v => v.set(-4.4, 3.3, -1.7), lift: 4, pr: 1 }, { text: () => s.P.w ? s.t < s.T2 - .05 ? 'Red: stop' : 'Green: go' : 'Green: go', at: v => v.set(XM + 2.4, 2.95, -.75), lift: 6, pr: 2 }];
      return s;
    }
  });
})();

/* ===== tabs/5-there-and-back ===== */
/* Tab 5: out and back on a straight track. Average speed uses distance; average velocity uses displacement. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, X0 = -6, A = 12, AL = .62, sg = (v, u) => (Math.abs(v) < .005 ? F(0) : (v > 0 ? '+' : '') + F(v)) + ' ' + u, side = v => Math.abs(v) < .005 ? 'zero' : v > 0 ? 'right' : 'left';
  LAB.tabs.push({
    nav: 'There and back', title: 'Average speed or average velocity?', table: true, tableTitle: 'Trip record', hold: 3.5,
    explain: 'A student runs 12 m to the right, then turns and comes back. Average speed uses the total distance. Average velocity uses the displacement. Right is positive (+), left is negative (−).',
    params: [
      { key: 'v1', type: 'range', label: 'Speed going out', min: 1, max: 3, step: .5, unit: 'm/s', def: 3, physical: true },
      { key: 'v2', type: 'range', label: 'Speed coming back', min: 1, max: 3, step: .5, unit: 'm/s', def: 1.5, physical: true },
      { key: 'b', type: 'range', label: 'Distance coming back', min: 0, max: 14, step: 1, dec: 0, unit: 'm', def: 12, physical: true },
      { key: 'time', type: 'time', label: 'Time (drag to scrub)', min: 0, max: 26, step: .05, dec: 2, unit: 's' }
    ],
    reads: [{ k: 's', label: 'Total distance', c: 'amber' }, { k: 'd', label: 'Displacement', c: 'cyan' }, { k: 'as', label: 'Average speed', c: 'amber' }, { k: 'av', label: 'Average velocity', c: 'cyan' }],
    steps: ['Press Start. Watch both averages when the student turns back.', 'Look at the end values for a full return trip. Which one is zero?', 'Set Distance coming back to 0 m. When are the two averages equal in size?', 'Set it to 14 m. What does the minus sign tell you?'],
    remember: ['Average speed = total distance ÷ total time.', 'Average velocity = displacement ÷ total time.', 'If you finish where you started, your average velocity is zero.', 'Average velocity can be positive, negative or zero. Average speed of a moving object is always positive.'],
    auto: [
      { set: { v1: 3, v2: 1.5, b: 12 }, say: 'Back at the start: the average velocity is zero, but the average speed is not.' },
      { set: { v1: 3, v2: 2, b: 0 }, say: 'One direction only: the two averages have the same size.' },
      { set: { v1: 2, v2: 2, b: 6 }, say: 'Half way back: the average velocity is smaller than the average speed.' }
    ],
    note: 'Each part is run at a steady speed. The turn is treated as instant.',
    build() {
      const { scene, root } = LAB.engine.stage(21), b = new K.Batch(), tr = K.once('track', () => new T.MeshStandardMaterial({ color: 0xa8482f, roughness: .95 }));
      LAB.plinth(b, 18.6, 8.2, -.1, -.5, .6); b.add(K.rbox(18.4, .1, 8, .02), M.grass(), [0, -.06, -.5]).add(K.rbox(17.4, .05, 3, .02), tr, [0, -.02, .5]); for (const z of [-.95, .5, 1.95]) b.add(K.box(17.4, .006, .06), M.satin(0xf4f4f0), [0, .006, z]);
      b.add(K.box(.1, .007, 2.9), M.glow(0xffc20e, .8), [X0, .007, .5]).add(K.box(.1, .007, 2.9), M.satin(0xffffff), [X0 + A, .007, .5]);
      for (const x of [X0, X0 + A]) b.add(K.lathe([[0, .5], [.03, .5], [.15, .04], [.24, .04], [.24, 0], [0, 0]], 28), M.satin(x < 0 ? 0xffc20e : 0xe0561f), [x, .004, -1.2]);
      LAB.bench(b, -3, -.01, -2.6); LAB.bench(b, 3, -.01, -2.6); b.build(root); root.add(LAB.trees([[-7, -.02, -3.4, .85], [0, -.02, -3.6, .9], [6.9, -.02, -3.4, .8]], 9));
      const sc = K.scale(9, '#0a3058', { h: .5, every: 1, zero: X0 }); sc.position.set(0, .0, 3.25); root.add(sc);
      const Z1 = 1.25, Z2 = 1.6, ZD = 2.25, line = (a, c, z) => K.path([[a, z], [c, z]], .05), r1 = K.ribbon(K.PATH, line(X0, X0 + A, Z1), .035, .07), r2 = K.ribbon(K.PATH, line(0, 14, Z2), .035, .07), arr = K.dispArrow(.1, .06), vel = K.dispArrow(1.15, .05), st = LAB.cast.student(); st.g.position.z = .1; root.add(r1, r2, arr, vel, st.g); let pd = 0;
      const s = LAB.timed({
        scene, root, tmax: 12, cam: { target: [0, .7, -.2], dir: [0, .55, 1], w: 20.2, h: 8.2, min: .28, max: 1.35, floor: 0, wNarrow: 18 },
        reset() { const { v1, v2, b } = s.P; s.T1 = A / v1; s.tmax = s.T1 + b / v2; r2.lay(line(X0 + A, X0 + A - (b || .1), Z2)); s.restart(); },
        go(t = s.t) { const f = Math.min(t, s.T1) * s.P.v1, g = Math.min(Math.max(0, t - s.T1) * s.P.v2, s.P.b); return { f, g, x: f - g, s: f + g, v: s.done || t === 0 ? 0 : t < s.T1 ? s.P.v1 : -s.P.v2 }; },
        sync() { const q = s.go(), x = X0 + q.x, mv = Math.abs(q.v); st.g.position.x = x; st.g.rotation.y = s.P.b ? Math.PI * K.smooth((s.t - s.T1) / .35) : 0; st.walk(mv ? Math.abs(q.s - pd) : 0, mv); pd = q.s; r1.part(q.f / A); r2.part(s.P.b ? q.g / s.P.b : 0); arr.set(X0, ZD, x, ZD); const d = Math.sign(q.v); vel.set(x + d * .4, .1, x + d * .4 + q.v * AL, .1); },
        clock: () => 't = ' + F(s.t) + ' s',
        read() {
          const q = s.go(), t = s.t, e = s.done, ok = t > .05, a = ok ? q.s / t : 0, v = ok ? q.x / t : 0, { v1, v2, b } = s.P, o1 = t >= s.T1 - 1e-6;
          const vd = !ok ? ['info', 'Ready', 'The start is at 0 m.'] : e ? b === 0 ? ['info', 'Same size', `The student moved in one direction only: ${F(A)} m ÷ ${F(t)} s = ${F(a)} m/s for both.`] : Math.abs(q.x) < .005 ? ['rest', 'Average velocity = 0 m/s', `The displacement is zero. The average speed is still ${F(q.s)} m ÷ ${F(t)} s = ${F(a)} m/s.`] : ['info', `Speed ${F(a, 2)} m/s, velocity ${sg(+v.toFixed(2), '').trim() && (v > 0 ? '+' : '') + F(v, 2)} m/s`, `Speed: ${F(q.s)} m ÷ ${F(t)} s. Velocity: ${sg(q.x, 'm')} ÷ ${F(t)} s. The student finished to the ${side(q.x)} of the start.`]
            : q.g > 0 ? ['info', 'Coming back', q.x > .005 ? 'The distance keeps growing, but the displacement is shrinking.' : 'The student has passed the start, so the displacement is now negative.'] : ['info', 'Going out', 'With one direction only, average speed and average velocity have the same size.'];
          return { r: { s: F(q.s) + ' m', d: sg(q.x, 'm'), as: ok ? F(a, 2) + ' m/s' : '…', av: ok ? (v > .004 ? '+' : '') + F(v, 2) + ' m/s' : '…' }, verdict: vd,
            table: { head: ['Part', 'Time', { t: 'Average speed', c: 'amber' }, { t: 'Average velocity', c: 'cyan' }], rows: [['Out', o1 ? F(s.T1, 2) + ' s' : '…', o1 ? F(v1, 2) + ' m/s' : '…', o1 ? '+' + F(v1, 2) + ' m/s' : '…'], ...(b ? [['Back', e ? F(b / v2, 2) + ' s' : '…', e ? F(v2, 2) + ' m/s' : '…', e ? F(-v2, 2) + ' m/s' : '…']] : []), ['Whole trip', e ? F(t, 2) + ' s' : '…', e ? F(a, 2) + ' m/s' : '…', e ? (v > .004 ? '+' : '') + F(v, 2) + ' m/s' : '…']] } };
        }
      });
      s.labels = [{ cls: 'cyan', text: () => { const v = s.go().v; return v ? 'Velocity ' + sg(v, 'm/s') : 'Student'; }, at: v => v.set(st.g.position.x, 1.8, .1), pr: 4 },
        { cls: 'amber', text: () => 'Distance ' + F(s.go().s) + ' m', show: () => s.go().f > 2, at: v => v.set(X0 + s.go().f / 2 + 1, .04, Z1), lift: 12, pr: 2 }, { cls: 'cyan', text: () => 'Displacement ' + sg(s.go().x, 'm'), show: () => s.go().f > 2, at: v => v.set(X0 + s.go().x / 2, .1, ZD), lift: -58, pr: 3 }, { text: 'Start', at: v => v.set(X0, .5, -1.2), lift: 6, pr: 1 }];
      return s;
    }
  });
})();

/* ===== tabs/6-challenge ===== */
/* Tab 6: choose the velocity that takes the rover to the flag at the right time. The answer is judged from the measured run. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, XM = 5, ZM = 4, Q = Math.PI / 4, AL = 1.3;
  const DIR = { E: [0, 'east'], NE: [1, 'north-east'], N: [2, 'north'], NW: [3, 'north-west'], W: [4, 'west'], SW: [5, 'south-west'], S: [6, 'south'], SE: [7, 'south-east'] };
  /* flag: [east, north] in metres. T: time on the clock at the flag. pre: what the rover does first, [seconds, east m/s]. */
  const MIS = {
    1: { q: 'The flag is 4 m east. Be there at 8 s.', flag: [4, 0], T: 8, pre: [], hint: '4 m ÷ 8 s' },
    2: { q: 'The flag is 3 m north. Be there at 4 s.', flag: [0, 3], T: 4, pre: [], hint: '3 m ÷ 4 s' },
    3: { q: 'The flag is 5 m west. Be there at 4 s.', flag: [-5, 0], T: 4, pre: [], hint: '5 m ÷ 4 s' },
    4: { q: 'The flag is 3 m south. The rover waits 4 s before it moves. Be there at 10 s.', flag: [0, -3], T: 10, pre: [[4, 0]], hint: '3 m ÷ (10 s − 4 s)' },
    5: { q: 'The rover first drives 4 m east in 4 s and rests for 2 s. Bring it back to the start at 14 s.', flag: [0, 0], T: 14, pre: [[4, 1], [2, 0]], hint: '4 m ÷ (14 s − 6 s)' }
  };
  const got = new Set();
  LAB.tabs.push({
    nav: 'Challenge', title: 'Velocity missions', startLabel: 'Launch rover', pips: 5, hold: 2.8,
    explain: 'Choose a speed and a direction for the rover, so that it is at the flag exactly at the given time. Each floor tile is 1 m wide.',
    params: [
      { key: 'm', type: 'choice', label: 'Mission', def: 1, physical: true, options: [1, 2, 3, 4, 5].map(v => ({ v, label: String(v) })) },
      { key: 'v', type: 'range', label: 'Speed', min: .25, max: 1.5, step: .25, dec: 2, unit: 'm/s', def: 1, physical: true },
      { key: 'dir', type: 'choice', label: 'Direction', def: 'N', physical: true, options: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].map(v => ({ v, label: v })) },
      { key: 'go', type: 'pad', label: 'Continue', options: [{ v: 'next', label: 'Next mission' }] }
    ],
    reads: [{ k: 'v', label: 'Your velocity', c: 'cyan' }, { k: 't', label: 'Clock' }, { k: 'd', label: 'Displacement from start', c: 'cyan' }, { k: 'av', label: 'Average velocity so far', c: 'cyan' }],
    steps: ['Read the mission in Live readings.', 'Work out speed = distance ÷ time available.', 'Set the speed and the direction, then press Launch rover.', 'If the rover misses the flag, use the measured result to correct your velocity.'],
    remember: ['A velocity needs the right speed and the right direction.', 'Waiting time leaves less time for the drive.', 'After a full return trip, the average velocity is zero.'],
    auto: [
      { set: { m: 1, v: .5, dir: 'E' }, say: 'Mission 1: 4 m ÷ 8 s = 0.50 m/s, east.' },
      { set: { m: 2, v: .75, dir: 'N' }, say: 'Mission 2: 3 m ÷ 4 s = 0.75 m/s, north.' },
      { set: { m: 3, v: 1, dir: 'W' }, say: 'A miss: 1.00 m/s is too slow. 5 m ÷ 4 s = 1.25 m/s is needed.' },
      { set: { m: 4, v: .5, dir: 'S' }, say: 'Mission 4: only 6 s are left for 3 m, so 0.50 m/s, south.' },
      { set: { m: 5, v: .5, dir: 'W' }, say: 'Mission 5: 4 m back in 8 s is 0.50 m/s, west.' }
    ],
    note: 'Speed changes are treated as instant.',
    build() {
      const { scene, root } = LAB.engine.stage(17), b = new K.Batch(), tile = [0x8f9aa6, 0x7f8b98].map((c, i) => K.once('tile' + i, () => new T.MeshPhysicalMaterial({ color: c, roughness: .4, clearcoat: .4, clearcoatRoughness: .2 })));
      LAB.plinth(b, 13.4, 10.6, -.1, 0, .6); b.add(K.rbox(13.2, .08, 10.4, .02), M.satin(0x182c46), [0, -.075, 0]);
      const G = K.rbox(.985, .06, .985, .008); root.add(...[0, 1].map(k => { const l = []; for (let x = -XM; x <= XM; x++) for (let z = -ZM; z <= ZM; z++) if (((x + z) & 1) === k) l.push([x, z]); const o = new T.InstancedMesh(G, tile[k], l.length), mx = new T.Matrix4(); l.forEach((p, i) => o.setMatrixAt(i, mx.makeTranslation(p[0], -.031, p[1]))); o.receiveShadow = true; o.frustumCulled = false; return o; }));
      for (const x of [-6.2, 6.2]) for (const z of [-4.8, 4.8]) b.add(K.lathe([[0, 0], [.16, 0], [.16, .03], [.06, .06], [.03, .1], [.028, .6], [.045, .63], [.03, .68], [0, .69]], 28), M.satin(0xffc20e), [x, -.035, z]);
      b.build(root); const rose = K.compass(.5); rose.position.set(6.07, -.02, 2.6); root.add(rose);
      const rover = LAB.rover(), s0 = K.spot(0xffc20e, .44), vel = K.dispArrow(.42, .055), rib = K.ribbon(K.PATH, K.path([[0, 0], [1, 0]]), .02, .05, 400), fl = new T.Group(), fb = new K.Batch(); rover.g.scale.setScalar(1.3);
      fb.add(K.cyl(.02, .024, 1.5, 16), M.metal(), [0, .75, 0]).add(K.extrude([[0, 1.48], [.62, 1.27], [0, 1.06]], .02, .003), M.satin(0x2e9e5b)).add(K.lathe([[0, 0], [.13, 0], [.13, .03], [.03, .06], [0, .06]], 28), M.dark()); fb.build(fl); const ring = K.spot(0x2e9e5b, .4); root.add(rover.g, s0, vel, rib, fl, ring);
      const s = LAB.timed({
        scene, root, res: null, edge: false, passed: () => got, cam: { target: [0, .3, .05], dir: [0, 1.15, 1], w: 15, h: 10, min: .28, max: 1.35, floor: 0, wNarrow: 13.4 },
        mis: () => MIS[s.P.m], t0: () => s.mis().pre.reduce((a, p) => a + p[0], 0),
        /* position after t seconds on the clock */
        go(t = s.t) {
          let x = 0, d = 0, u = t, v = 0; const ps = s.mis().pre; for (const p of ps) { const k = Math.min(u, p[0]); x += p[1] * k; d += Math.abs(p[1]) * k; u -= k; if (u <= 1e-9 && t > 0) { v = p[1]; break; } }
          const a = DIR[s.P.dir][0] * Q, k = Math.max(0, t - s.t0()) * s.P.v, me = t > s.t0() || !ps.length; if (me) v = s.P.v;
          return { x: x + Math.cos(a) * k, n: Math.sin(a) * k, d: d + k, v, a: me ? a : 0, me };
        },
        reset() {
          s.res = null; s.edge = false; const M0 = s.mis(), t0 = s.t0(), a = DIR[s.P.dir][0] * Q, x0 = s.go(t0).x, cx = Math.cos(a), cn = Math.sin(a), lim = (p, c, m) => Math.abs(c) < 1e-6 ? 1e9 : (c > 0 ? m - p : m + p) / Math.abs(c), room = Math.min(lim(x0, cx, XM), lim(0, cn, ZM)) / s.P.v;
          s.edge = room < M0.T - t0 - 1e-6; s.tmax = s.edge ? t0 + room : M0.T; s.restart(); // the rover stops at the edge of the floor
          const off = M0.flag[0] === 0 && M0.flag[1] === 0 ? .62 : 0; fl.position.set(M0.flag[0] + off, 0, -M0.flag[1] - off); ring.position.set(M0.flag[0], .004, -M0.flag[1]); ring.visible = !off;
          const p = [], N = 200; for (let i = 0; i <= N; i++) { const g = s.go(s.tmax * i / N); if (!p.length || Math.hypot(g.x - p[p.length - 1][0], g.n + p[p.length - 1][1]) > 1e-4) p.push([g.x, -g.n]); } s.path = K.path(p.length > 1 ? p : [[0, 0], [.01, 0]]); rib.lay(s.path);
        },
        manual() { s.P.v = 1; s.P.dir = 'NE'; s.reset(); }, // do not hand over the demonstrated answer
        action() { s.P.m = s.P.m % 5 + 1; s.reset(); return 'stop'; },
        sync() {
          const g = s.go(), t0 = s.t0(), end = DIR[s.P.dir][0] * Q; let a = g.a; if (!g.me && end) { const e = end > Math.PI ? end - 2 * Math.PI : end; a = e * K.smooth((s.t - t0 + 1) / 1); } // turns on the spot during the last second of the wait
          rover.g.position.set(g.x, 0, -g.n); rover.g.rotation.y = a; rover.roll(g.d / 1.3); rib.part(g.d / s.path.L); const v = s.done ? 0 : g.me ? s.P.v : g.v, c = Math.cos(a), n = Math.sin(a), L = .5 + v * AL; vel.set(g.x + c * .5, -g.n - n * .5, g.x + c * L, -g.n - n * L);
        },
        clock: () => 'clock ' + F(s.t) + ' s',
        read() {
          const g = s.go(), m = s.mis(), d = Math.hypot(g.x, g.n), me = F(s.P.v, 2) + ' m/s ' + DIR[s.P.dir][1], gap = Math.hypot(g.x - m.flag[0], g.n - m.flag[1]), z = d < .005;
          const vd = s.res === null ? ['info', 'Mission ' + s.P.m, m.q] : s.res ? ['rest', `Mission ${s.P.m} complete`, `Velocity needed: ${m.hint} = ${me}.` + (z ? ' The average velocity of the whole trip is zero.' : '')] : ['info', 'Not yet', s.edge ? `The rover reached the edge of the floor at ${F(s.t)} s. Check the speed and the direction. ${m.q}` : `At ${F(m.T)} s the rover is ${F(gap)} m from the flag. ${m.q}`];
          return { r: { v: me, t: F(s.t) + ' s', d: z ? '0.0 m' : F(d) + ' m ' + LAB.bearing(g.x, g.n), av: s.t < .05 ? '…' : z ? '0.00 m/s' : F(d / s.t, 2) + ' m/s ' + LAB.bearing(g.x, g.n) }, verdict: vd };
        }
      }, () => { s.res = null; if (s.done) { const g = s.go(), m = s.mis(); s.res = !s.edge && Math.hypot(g.x - m.flag[0], g.n - m.flag[1]) < .02; if (s.res && LAB.app.mode === 'manual') got.add(s.P.m); } });
      const up = () => s.go().me && DIR[s.P.dir][0] > 0 && DIR[s.P.dir][0] < 4; // the label moves below the rover when the arrow points north
      s.labels = [{ cls: 'cyan', text: () => { const g = s.go(); return s.done || (!g.me && !g.v) ? 'Rover' : F(g.me ? s.P.v : g.v, 2) + ' m/s ' + (g.me ? DIR[s.P.dir][1] : 'east'); }, at: v => v.set(rover.g.position.x, up() ? 0 : .98, rover.g.position.z + (up() ? .4 : 0)), get lift() { return up() ? -34 : 14; }, pr: 3 }, { text: 'Start', at: v => v.set(0, .01, .4), lift: -30, pr: 1 }, { text: () => 'Flag, at ' + s.mis().T + ' s', at: v => v.set(fl.position.x, 1.5, fl.position.z), lift: 6, pr: 2 }];
      return s;
    }
  });
})();

/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['speed', 'velocity', 'measure', 'average', 'return', 'challenge'];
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
