/* Simple Machines lab. Needs three.js r128 (three.min.js). Includes three.js r128 example add-ons (MIT). */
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
    const coat = n === 'ceramic' || n === 'orange' || n === 'blue'; m = new T[coat ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial']({ color: c, roughness: r, metalness: me }); if (coat) { m.clearcoat = .55; m.clearcoatRoughness = .12; }
    if (x.tex) { m.roughnessMap = K.tex('t_' + x.tex, false, TILE[x.tex]); m.roughness = Math.min(1, r * 1.6); if (x.tex === 'grain') { m.bumpMap = m.roughnessMap; m.bumpScale = .00005; } }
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
      l_lever: dark(1200, 72, 'LEVER RIG   0 – 20 kg', 44), l_pulley: dark(1200, 72, 'PULLEY RIG   0 – 20 kg', 44), l_wheel: dark(1200, 72, 'WHEEL AND AXLE', 44), l_wedge: dark(1200, 72, 'WEDGE PRESS   0 – 40 kg', 44), l_jack: dark(1200, 72, 'SCREW JACK   0 – 200 kg', 44), l_ramp: dark(660, 200, 'LOADING DOCK', 80),
      l_5kg: plate(256, 103, '#12181f', '5 kg', 84, '#ffffff'), l_10kg: plate(480, 100, '#12181f', '10 kg', 84, '#ffffff'), l_50kg: plate(480, 102, '#12181f', '50 kg', 88, '#ffffff'), hscale: scale(0, .84), wscale: scale(0, .56), jscale: scale(0, .56),
      l_beam: print(2048, 38, (g, W, H) => { g.fillStyle = '#e9edf0'; g.fillRect(0, 0, W, H); for (let i = 0; i <= 160; i++) { const t = i % 10 === 0; g.fillStyle = t ? '#b01030' : '#26323c'; g.fillRect(i / 160 * W - (t ? 2 : 1), 0, t ? 4 : 2, H * (t ? .95 : i % 5 ? .4 : .65)); } })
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
/* ===== models/workshop ===== */
/* The workshop, the stage, the shared instruments and the six machines. Lengths are in metres; the stage top is y = 0. */
(function () {
  const LAB = window.LAB, K = LAB.kit, E = LAB.engine, T = THREE, AS = window.LAB_ASSETS, F = LAB.fmt, { sin, cos, tan, PI } = Math;
  LAB.G = 9.8; LAB.T0 = .5;
  LAB.N = v => F(v, v < 99.95 ? 1 : 0) + ' N';
  /* The room is a path-traced picture projected from its middle onto its own floor, walls and ceiling. */
  const hall = () => K.once('hall', () => {
    const s = new T.Scene(), m = new T.ShaderMaterial({ side: T.BackSide, uniforms: { t: { value: K.tex('pano', false, 0, true) }, m: { value: AS.hall.pmax * .55 } }, vertexShader: 'varying vec3 p;void main(){p=position-vec3(0.,.95,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform sampler2D t;uniform float m;void main(){vec3 d=normalize(p);vec2 q=vec2(atan(d.x,-d.z)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5);vec3 c=texture2D(t,q).rgb;c*=c;gl_FragColor=vec4(min(c*c*m,vec3(9.)),1.);}' });
    const w = new T.Mesh(new T.BoxGeometry(14, 4.9, 13).translate(0, 2.15, 0), m); w.frustumCulled = false; s.add(w); return s;
  });
  LAB.stage = (key = 1.5) => {
    const { scene, root } = E.stage('env', 3.6, key, [0, .5, 0]), s = { scene, root, bg: hall(), mirror: 0, hide: [], t: 0, done: false }, d = K.part('dais', 'dais'); d.children.forEach(m => { m.castShadow = false; if (m.name === 'stage') E.polish(m.material); }); scene.add(d); s.hide.push(d);
    s.add = (set, part, p = [0, 0, 0], o = {}) => { const g = K.part(set, part, o.swap), par = o.par || root; g.position.set(...p); if (o.ry) g.rotation.y = o.ry; par.add(g); if (o.ct) { const c = K.contact(set), h = new T.Group(); h.add(c); h.position.set(p[0], 0, p[2]); h.rotation.y = o.ry || 0; par.add(h); s.hide.push(h); } return g; };
    s.display = (x, z, ry = 0) => { const m = K.screen(1180, 692); const g = new T.Group(); root.add(g); g.position.set(x, 0, z); g.rotation.y = ry; s.add('display', 'display', [0, 0, 0], { par: g, swap: { screen: m }, ct: true }); m.place = (x, z, ry) => { g.position.set(x, 0, z); g.rotation.y = ry; }; return m; };
    /* Work columns: 25 light bars each, all with the same scale */
    s.columns = (x, z, list) => {
      const y0 = .062, n = 25, st = .021, dx = .24, M = new T.Matrix4(), c = new T.Color(), g = new T.BoxGeometry(.056, .0165, .030), cs = list.map(([, hex], i) => { const q = x + (i - (list.length - 1) / 2) * dx; s.add('gauge', 'column', [q, 0, z], { ct: true }); const b = new T.InstancedMesh(g, new T.MeshBasicMaterial(), n); for (let k = 0; k < n; k++) { M.setPosition(q, y0 + (k + .5) * st, .002 + z); b.setMatrixAt(k, M); b.setColorAt(k, c.set(0)); } b.frustumCulled = false; root.add(b); const col = new T.Color(); col.setHex(hex); return { b, q, col }; });
      return { set(v, max) { cs.forEach((o, i) => { for (let k = 0; k < n; k++) { const u = K.clamp(v[i] / max * n - k, 0, 1); o.b.setColorAt(k, c.setRGB(.016, .024, .032).lerp(o.col, u).multiplyScalar(1 - u * .35)); } o.b.instanceColor.needsUpdate = true; }); }, labels: list.map((l, i) => ({ cls: l[2], pr: 1, text: l[0], at: v => v.set(cs[i].q, .62, z), lift: 6 })) };
    };
    return s;
  };
  /* Straight cable between two points */
  LAB.cord = (root, r = .0032, c = 0xaab3ba) => { const m = K.mesh(new T.CylinderGeometry(r, r, 1, 12).rotateZ(PI / 2).translate(.5, 0, 0), new T.MeshStandardMaterial({ color: c, roughness: .38, metalness: .85 })); root.add(m); const D = new T.Vector3(), X = new T.Vector3(1, 0, 0); m.set = (a, b) => { D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); m.scale.set(D.length() || 1e-5, 1, 1); m.position.set(...a); m.quaternion.setFromUnitVectors(X, D.normalize()); }; return m; };
  /* Force arrow from a point along a direction */
  LAB.arrow = (root, c = 0xe0263c) => { const g = new T.Group(), m = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .55, roughness: .35 }), a = K.mesh(new T.CylinderGeometry(.011, .011, 1, 20).rotateZ(-PI / 2).translate(.5, 0, 0), m, null, false), b = K.mesh(new T.ConeGeometry(.030, .062, 28).rotateZ(-PI / 2), m, null, false), D = new T.Vector3(), X = new T.Vector3(1, 0, 0); g.add(a, b); root.add(g); g.put = (p, d, L) => { L = Math.max(L, .075); g.position.set(...p); g.quaternion.setFromUnitVectors(X, D.set(...d).normalize()); a.scale.x = L - .06; b.position.x = L - .031; }; return g; };
  const len = e => K.clamp(.10 + e * .0012, .11, .42);
  /* Lift through D in exactly T seconds, from rest to rest. */
  LAB.run = (D, T) => { const r = Math.min(.35, T * .2); return LAB.glide(D, D / (T - r), r); };
  LAB.view = o => Object.assign({ target: [0, .80, 0], dir: [-.10, .13, 1], w: 2.95, h: 1.86, wNarrow: 2.8, fovNarrow: 44, far: 6, min: .25, max: 1.25, floor: .1, box: [-5.2, 5.2, .06, 3.2, -4.4, 5.8] }, o);

  /* ---------- the machines ----------
     Each one has calc(P): W load (N), E effort (N), h load distance, D effort distance; and set(P, u) for the pose at u = 0..1.
     All use the ideal rule E × D = W × h, except the ramp when friction is switched on. */
  const group = s => { const g = new T.Group(); s.root.add(g); return g; }, dev = () => { const m = K.screen(300, 208, 1.1); m.show = (e, hide) => m.set(hide ? '?' : F(e, 1), (g, W, H) => { LAB.txt(g, 'EFFORT', W / 2, 44, 36, '#93adba', 700); LAB.txt(g, hide ? '? N' : LAB.N(e), W / 2, 128, 74, '#ff8d96', 800); }); return m; };
  const winch = (s, par, kind, d) => { const g = s.add('effort', kind, [0, 0, 0], { par, swap: { dev: d } }), r = K.part('effort', 'reel'); r.position.set(-.070, .004, .061); g.add(r); g.turn = q => { r.rotation.z = q / .035; }; return g; };
  const hanger = (s, par, max = 4) => { const w = new T.Group(); par.add(w); w.add(K.part('load', 'hanger')); const ds = []; for (let i = 0; i < max; i++) { const d = K.part('load', 'disc'); d.position.y = .010 + .0288 * i; d.rotation.y = [0, .25, -.2, .12][i]; w.add(d); ds.push(d); } let can = null; const seal = () => { can = new T.Group(); const lab = K.screen(256, 128, .9), cy = (r, h, y, m) => can.add(K.mesh(new T.CylinderGeometry(r, r, h, 56), m, [0, y, 0])); lab.set('q', (g, W, H) => LAB.txt(g, '?', W / 2, H / 2 + 6, 110, '#ffd27a', 800)); const pl = new T.MeshStandardMaterial({ color: 0xd3d8db, roughness: .3 }), or = new T.MeshStandardMaterial({ color: 0xd8501a, roughness: .35 }), dk = new T.MeshStandardMaterial({ color: 0x23292f, roughness: .5, metalness: .4 }); cy(.080, .110, .070, pl); cy(.084, .014, .017, dk); cy(.084, .014, .123, dk); cy(.0815, .008, .100, or); can.add(K.mesh(new T.CylinderGeometry(.0812, .0812, .05, 24, 1, true, -.45, .9), lab, [0, .062, 0], false)); w.add(can); };
    w.mass = (m, sealed) => { ds.forEach((d, i) => { d.visible = !sealed && i < Math.round(m / 5); }); if (sealed && !can) seal(); if (can) can.visible = !!sealed; }; return w; };
  const R = LAB.rigs = {};

  /* Inclined plane. Dock edge at x = X, height .52 m; the load always rises 0.40 m. */
  R.ramp = (s, X) => {
    const g = group(s), dv = dev(), d2 = dev(), H0 = .52, H = .4, LEN = { 2: 1.04, 3: 1.56, 4: 2.08 }; s.add('ramp', 'dock', [X, 0, 0], { par: g, ct: true }); const rp = {}; [2, 3, 4].forEach(k => { rp[k] = s.add('ramp', 'r' + k, [X, 0, 0], { par: g }); });
    const tr = s.add('ramp', 'trolley', [0, 0, 0], { par: g }), wh = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const w = K.part('ramp', 'wheel'); w.position.set(a * .08, .028, b * .082); tr.add(w); return w; }), sl = [0, 1, 2].map(i => { const b = K.part('load', 'slab'); b.position.y = .058 + .0445 * i; tr.add(b); return b; });
    const w1 = winch(s, g, 'side', dv), w2 = winch(s, g, 'down', d2), hook = s.add('ramp', 'hook', [0, 0, 0], { par: g }), cable = LAB.cord(g), sling = [0, 1, 2, 3].map(() => LAB.cord(g, .0022)), ar = LAB.arrow(g), at = { load: [0, 0, 0], eff: [0, 0, 0] };
    return { g, at, H,
      calc: P => { const W = P.m * LAB.G, k = P.path; if (!k) return { W, E: W, h: H, D: H, k }; const a = Math.asin(1 / k); return { W, E: W * (1 / k + (P.mu ? .2 * cos(a) : 0)), h: H, D: H * k, k, a }; },
      set(P, u) {
        const c = this.calc(P), k = P.path; [2, 3, 4].forEach(q => { rp[q].visible = q === k; }); sl.forEach((b, i) => { b.visible = i < P.m / 10; }); dv.show(k ? c.E : 0); d2.show(k ? 0 : c.E); hook.visible = !k; sling.forEach(q => { q.visible = !k; }); const top = .06 + .0445 * P.m / 10;
        if (k) { const a = c.a, L = LEN[k], q = L - .12 - c.D * (1 - u), x = X - (L - q) * cos(a), y = H0 - (L - q) * sin(a), n = .050; tr.position.set(x, y, 0); tr.rotation.z = a; wh.forEach(w => { w.rotation.z = -c.D * u / .028; }); const e = [x + .15 * cos(a) - n * sin(a), y + .15 * sin(a) + n * cos(a), 0], C = [X + .40, H0 + n / cos(a) + .40 * tan(a), 0]; w1.position.set(...C); w1.rotation.z = a; w1.turn(c.D * u); w2.turn(0); cable.set(e, [C[0] - .15 * cos(a), C[1] - .15 * sin(a), 0]); ar.put([e[0], e[1], .035], [cos(a), sin(a), 0], Math.min(len(c.E), Math.max(.09, Math.hypot(C[0] - e[0], C[1] - e[1]) - .19))); at.load = [x - top * sin(a), y + top * cos(a), .1]; at.eff = [e[0] + .10 * cos(a), e[1] + .10 * sin(a), .04]; }
        else { const x = X - .20, y = H * u; tr.position.set(x, y, 0); tr.rotation.z = 0; wh.forEach(w => { w.rotation.z = 0; }); const hy = y + .34; hook.position.set(x, hy, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b], i) => sling[i].set([x + a * .10, y + .098, b * .085], [x, hy - .008, 0])); w1.position.set(X + .40, .80, 0); w1.rotation.z = 0; w1.turn(0); w2.turn(H * u); cable.set([x, hy + .09, 0], [x, 1.26, 0]); ar.put([x + .03, hy + .10, .02], [0, 1, 0], len(c.E)); at.load = [x - .02, y + top, .1]; at.eff = [x + .03, hy + .10 + len(c.E), .02]; }
        w2.position.set(X - .20, 1.362, 0); return c;
      } };
  };
  R.ramp.name = { 0: 'Straight up', 2: 'Steep ramp', 3: 'Medium ramp', 4: 'Long ramp' };

  /* Lever. Pivot at height .80; the beam swings from −9° to +9°. All forces are vertical. */
  R.lever = (s, X) => {
    const g = group(s), dv = dev(), A = .16, PY = .80; s.add('lever', 'frame', [X, 0, 0], { par: g, ct: true }); const st = s.add('lever', 'stand', [X, .07, 0], { par: g }), beam = s.add('lever', 'beam', [0, 0, 0], { par: g }); st.position.y = 0;
    const mk = () => { const c = s.add('lever', 'clamp', [0, 0, 0], { par: g }), e = s.add('lever', 'eye', [0, 0, 0], { par: g }); return { c, e }; }, cl = mk(), ce = mk(), hg = hanger(s, g), up = winch(s, g, 'up', dv), dn = winch(s, g, 'down', dv), cable = LAB.cord(g), ar = LAB.arrow(g), at = { load: [0, 0, 0], eff: [0, 0, 0], piv: [0, 0, 0] };
    const arms = P => P.k === 1 ? [P.La, P.Ea] : P.k === 2 ? [P.Lb, 1.5] : [1.5, P.Eb];
    return { g, at, arms,
      calc: P => { const W = P.m * LAB.G, [a, b] = arms(P); return { W, a, b, E: W * a / b, h: 2 * a * sin(A), D: 2 * b * sin(A) }; },
      set(P, u) {
        const c = this.calc(P), one = P.k === 1, px = one ? X : X - .75, th = Math.asin(sin(A) * (2 * u - 1)) * (one ? -1 : 1), C = cos(th), S = sin(th), sg = one ? -1 : 1; st.position.x = px; const o = one ? 0 : .80; beam.position.set(px + o * C, PY + o * S, 0); beam.rotation.z = th;
        const pL = [px + sg * c.a * C, PY + sg * c.a * S], pE = [px + c.b * C, PY + c.b * S]; for (const [q, p] of [[cl, pL], [ce, pE]]) { q.c.position.set(p[0], p[1], 0); q.c.rotation.z = th; q.e.position.set(p[0], p[1], 0); } ce.e.rotation.z = one ? 0 : PI;
        hg.position.set(pL[0], pL[1] - .375, 0); hg.mass(P.m, P.sealed); dv.show(c.E, P.hide); up.visible = one; dn.visible = !one; const w = one ? up : dn; w.position.set(pE[0], one ? .160 : 1.413, 0); w.turn(c.D * u); one ? cable.set([pE[0], .27, 0], [pE[0], pE[1] - .066, 0]) : cable.set([pE[0], pE[1] + .066, 0], [pE[0], 1.31, 0]);
        const d = one ? -1 : 1; ar.put([pE[0], pE[1] + d * .075, .025], [0, d, 0], Math.min(len(c.E), .30)); at.load = [pL[0], pL[1] - .23, .09]; at.eff = [pE[0], pE[1] + (one ? .035 : .20), .03]; at.piv = [px, .30, .06]; c.pL = pL; c.pE = pE; c.px = px; return c;
      } };
  };

  /* Pulleys. n = number of rope parts that hold up the load. The load rises 0.30 m. */
  R.pulley = (s, X) => {
    const g = group(s), dv = dev(), H = .30, FY = 1.66, UY = 1.50, r = .055, RR = .15, rr = .0042; s.add('pulley', 'frame', [X, 0, 0], { par: g, ct: true }); s.add('pulley', 'hang', [X, FY, 0], { par: g }); const big = s.add('pulley', 'big', [X, FY, 0], { par: g }), h2 = s.add('pulley', 'hang2', [X - .315, UY, 0], { par: g }), U = s.add('pulley', 'small', [X - .315, UY, 0], { par: g }), L1 = s.add('pulley', 'small', [0, 0, 0], { par: g }), L2 = s.add('pulley', 'small', [0, 0, 0], { par: g }), y1 = s.add('pulley', 'yoke1', [0, 0, 0], { par: g }), y2 = s.add('pulley', 'yoke2', [0, 0, 0], { par: g }), an = s.add('pulley', 'anchor', [0, 1.785, 0], { par: g }), grip = s.add('pulley', 'grip', [X + RR, 1, 0], { par: g, swap: { dev: dv } }), hg = hanger(s, g), ar = LAB.arrow(g);
    const cord = [0, 1, 2, 3, 4].map(() => LAB.cord(g, rr, 0xd9d2bf)), rm = cord[0].material; cord.forEach(c => { c.material = rm; }); rm.metalness = 0; rm.roughness = .7; const arc = (R, up) => { const m = K.mesh(new T.TorusGeometry(R, rr, 10, 48, PI).rotateZ(up ? 0 : PI), rm); g.add(m); return m; }, aF = arc(RR, 1), aU = arc(r, 1), aL = [arc(r, 0), arc(r, 0)];
    const marks = new T.InstancedMesh(new T.CylinderGeometry(rr * 1.18, rr * 1.18, .016, 12), new T.MeshStandardMaterial({ color: 0xc8321f, roughness: .6 }), 48), M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), I = new T.Vector3(1, 1, 1), Y = new T.Vector3(0, 1, 0), O = new T.Vector3(); marks.frustumCulled = false; g.add(marks); const at = { load: [0, 0, 0], eff: [0, 0, 0], str: [] };
    return { g, at, H,
      calc: P => { const W = P.m * LAB.G; return { W, E: W / P.n, h: H, D: H * P.n }; },
      set(P, u) {
        const c = this.calc(P), n = P.n, h = H * u, hy = .10 + h, yc = hy + .437, gy = 1.38 - c.D * u, xl = X + { 1: -.15, 2: -.205, 4: -.315 }[n]; hg.position.set(xl, hy, 0); hg.mass(P.m, P.sealed); grip.position.y = gy; dv.show(c.E, P.hide); big.rotation.z = -c.D * u / RR;
        y1.visible = n === 2; y2.visible = n === 4; L1.visible = n > 1; L2.visible = U.visible = h2.visible = n === 4; an.visible = n > 1; aU.visible = aL[1].visible = n === 4; aL[0].visible = n > 1; an.position.x = X + (n === 2 ? -.26 : -.48); aF.position.set(X, FY, 0); const ge = gy + .078, xF = X - RR;
        /* the rope, from the grip back to its fixed end: straight parts and half circles */
        const seg = [['l', [X + RR, ge], [X + RR, FY]], ['a', X, FY, RR, 0, PI]]; let up = n === 1 ? hy + .318 : yc;
        seg.push(['l', [xF, FY], [xF, up]]);
        if (n === 2) { const x = X - .205; y1.position.set(x, yc, 0); L1.position.set(x, yc, 0); L1.rotation.z = h / r; aL[0].position.set(x, yc, 0); seg.push(['a', x, yc, r, 0, -PI], ['l', [x - r, yc], [x - r, 1.785]]); }
        if (n === 4) { const x2 = X - .205, x1 = X - .425, xu = X - .315; y2.position.set(xu, yc, 0); L2.position.set(x2, yc, 0); L1.position.set(x1, yc, 0); U.rotation.z = -2 * h / r; L1.rotation.z = h / r; L2.rotation.z = 3 * h / r; aL[0].position.set(x1, yc, 0); aL[1].position.set(x2, yc, 0); aU.position.set(xu, UY, 0); seg.push(['a', x2, yc, r, 0, -PI], ['l', [x2 - r, yc], [x2 - r, UY]], ['a', xu, UY, r, 0, PI], ['l', [xu - r, UY], [xu - r, yc]], ['a', x1, yc, r, 0, -PI], ['l', [x1 - r, yc], [x1 - r, 1.785]]); }
        let ci = 0, k = 0, d = .06, a0 = 0; at.str = []; for (const q of seg) { const L = q[0] === 'l' ? Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]) : PI * q[3]; if (q[0] === 'l') { cord[ci].visible = true; cord[ci++].set([...q[1], 0], [...q[2], 0]); if (ci > 1) at.str.push(q[1][0]); }
          while (d < a0 + L && k < 48) { const t = (d - a0) / L; if (q[0] === 'l') { V.set(q[1][0], q[1][1] + (q[2][1] - q[1][1]) * t, 0); Q.identity(); } else { const w = q[4] + (q[5] - q[4]) * t; V.set(q[1] + q[3] * cos(w), q[2] + q[3] * sin(w), 0); Q.setFromUnitVectors(Y, O.set(-sin(w), cos(w), 0)); } marks.setMatrixAt(k++, M.compose(V, Q, I)); d += .10; } a0 += L; }
        for (; ci < 5; ci++) cord[ci].visible = false; for (; k < 48; k++) marks.setMatrixAt(k, M.makeScale(0, 0, 0)); marks.instanceMatrix.needsUpdate = true;
        ar.put([X + RR + .115, gy + .05, .0], [0, -1, 0], Math.min(len(c.E), .28)); at.load = [xl, hy + .17, .08]; at.eff = [X + RR + .03, gy + .06, .05]; c.yc = yc; return c;
      } };
  };

  /* Wheel and axle, axis at height 1.06. The load rises 0.40 m. */
  R.wheel = (s, X) => {
    const g = group(s), dv = dev(), H = .40, AY = 1.06, rr = .0042; s.add('wheel', 'frame', [X, 0, 0], { par: g, ct: true }); const sp = new T.Group(); sp.position.set(X, AY, 0); g.add(sp); const wh = {}, ax = {}, rm = new T.MeshStandardMaterial({ color: 0xd9d2bf, roughness: .7 }), rim = {}, hel = {};
    [.2, .3, .4].forEach(q => { wh[q] = s.add('wheel', 'w' + q * 100, [0, 0, 0], { par: sp }); rim[q] = K.mesh(new T.TorusGeometry(q + rr * .6, rr, 10, 128), rm); sp.add(rim[q]); });
    class Helix extends T.Curve { constructor(r, n) { super(); this.r = r; this.n = n; } getPoint(t, o = new T.Vector3()) { const a = PI - 2.4 * PI + t * this.n * 2 * PI; return o.set(this.r * cos(a), this.r * sin(a), .095 + t * this.n * .0098); } }
    [.05, .10].forEach(q => { ax[q] = s.add('wheel', 'a' + Math.round(q * 100), [0, 0, 0], { par: sp }); const n = 1.2 + H / (2 * PI * q); hel[q] = K.mesh(new T.TubeGeometry(new Helix(q, n), 240, rr, 8), rm); hel[q].n = n; sp.add(hel[q]); });
    const up = winch(s, g, 'up', dv), cE = LAB.cord(g, rr), cL = LAB.cord(g, rr), hg = hanger(s, g), ar = LAB.arrow(g), at = { load: [0, 0, 0], eff: [0, 0, 0], R: [0, 0, 0], r: [0, 0, 0] }; cE.material = cL.material = rm;
    return { g, at, H,
      calc: P => { const W = P.m * LAB.G; return { W, E: W * P.r / P.R, h: H, D: H * P.R / P.r, turns: H / (2 * PI * P.r) }; },
      set(P, u) {
        const c = this.calc(P), h = H * u, a = h / P.r, nn = 1.2 + a / (2 * PI); [.2, .3, .4].forEach(q => { wh[q].visible = rim[q].visible = q === P.R; }); [.05, .10].forEach(q => { ax[q].visible = hel[q].visible = q === P.r; }); sp.rotation.z = -a; hel[P.r].geometry.setDrawRange(0, Math.round(nn / hel[P.r].n * 240) * 48);
        const z = .095 + nn * .0098, hy = .08 + h; cL.set([X - P.r, AY, z], [X - P.r, hy + .318, z]); hg.position.set(X - P.r, hy, z); hg.mass(P.m, P.sealed); const x = X + P.R + rr * .6; up.position.set(x, .146, 0); up.turn(c.D * u); cE.set([x, .255, 0], [x, AY, 0]); dv.show(c.E, P.hide); ar.put([x + .02, AY - .22, .012], [0, -1, 0], Math.min(len(c.E), .38)); at.load = [X - P.r, hy + .15, z + .08]; at.eff = [x + .02, AY - .24, .03]; at.R = [X + P.R * .5, AY + P.R * .87, .03]; at.r = [X, AY + P.r, .24]; c.a = a; return c;
      } };
  };

  /* Wedge pushed under a guided load. The load rises 0.12 m. k = push distance ÷ rise. */
  R.wedge = (s, X) => {
    const g = group(s), dv = dev(), H = .12, r = .022, Y0 = .100; s.add('wedge', 'frame', [X, 0, 0], { par: g, ct: true, swap: { dev: dv } }); const rod = s.add('wedge', 'rod', [0, 0, 0], { par: g }), w = {}; [2, 3, 4].forEach(k => { w[k] = s.add('wedge', 'v' + k, [0, Y0, 0], { par: g }); }); const tb = s.add('wedge', 'table', [X, 0, 0], { par: g }), ro = s.add('wedge', 'roller', [X, 0, 0], { par: g }), sl = [0, 1, 2, 3].map(i => { const b = K.part('load', 'slab'); b.position.y = .0637 + .0445 * i; tb.add(b); return b; }), ar = LAB.arrow(g), at = { load: [0, 0, 0], eff: [0, 0, 0], w: [0, 0, 0] };
    return { g, at, H,
      calc: P => { const W = P.m * LAB.G; return { W, E: W / P.k, h: H, D: H * P.k }; },
      set(P, u) {
        const c = this.calc(P), k = P.k, p = .07 + c.D * u, f = Math.atan(1 / k), y = Y0 + p / k + r / cos(f); [2, 3, 4].forEach(q => { w[q].visible = q === k; }); w[k].position.x = X + p; rod.position.set(X + p - .6, 0, 0); tb.position.y = ro.position.y = y; ro.rotation.z = c.D * u / cos(f) / r; sl.forEach((b, i) => { b.visible = i < P.m / 10; }); dv.show(c.E, P.hide);
        ar.put([X + p - .60 - len(c.E), .155, .075], [1, 0, 0], len(c.E)); at.load = [X, y + .064 + .0445 * P.m / 10, .06]; at.eff = [X + p - .60 - len(c.E) * .5, .17, .08]; at.w = [X + p - .42, Y0 + .30 / k, .05]; c.y = y; return c;
      } };
  };

  /* Screw jack. One turn raises the load by one pitch. The load rises 0.06 m. */
  R.jack = (s, X) => {
    const g = group(s), H = .06; s.add('jack', 'frame', [X, 0, 0], { par: g, ct: true }); const sc = new T.Group(); g.add(sc); const th = { 10: K.part('jack', 's10'), 20: K.part('jack', 's20') }, bar = K.part('jack', 'bar'), kn = K.part('jack', 'knob'); sc.add(th[10], th[20], bar, kn); bar.position.y = kn.position.y = .026; const cup = s.add('jack', 'cup', [X, 0, 0], { par: g }), bl = [0, 1, 2, 3].map(i => { const b = K.part('load', 'block'); b.position.y = .042 + .0792 * i; cup.add(b); return b; }), ar = LAB.arrow(g), at = { load: [0, 0, 0], eff: [0, 0, 0], s: [0, 0, 0] };
    return { g, at, H,
      calc: P => { const W = P.M * LAB.G, D = 2 * PI * P.R * H / (P.p / 1000); return { W, E: W * H / D, h: H, D, turns: H / (P.p / 1000) }; },
      set(P, u) {
        const c = this.calc(P), y = .350 + H * u, a = 2 * PI * c.turns * u - .5; th[10].visible = P.p === 10; th[20].visible = P.p === 20; sc.position.set(X, y, 0); sc.rotation.y = a; bar.scale.x = P.R + .08; bar.position.x = -.08 + .1 * (P.R + .08); kn.position.x = P.R - .05; cup.position.y = y + .064; bl.forEach((b, i) => { b.visible = i < P.M / 50; });
        const kx = X + P.R * cos(a), kz = -P.R * sin(a); ar.put([kx - .02 * sin(a), y + .055, kz - .02 * cos(a)], [-sin(a), 0, -cos(a)], .16); at.load = [X, y + .106 + .0792 * P.M / 50, .05]; at.eff = [kx, y + .06, kz]; at.s = [X + .15, .325, .03]; c.now = c.turns * u; return c;
      } };
  };

  /* ---------- shared behaviour of the tabs ---------- */
  /* Clock: 0.5 s of rest, then the machine moves slowly from u = 0 to 1. */
  LAB.drive = (s, calc, time) => { s.reset = () => { s.c = calc(s.P); s.T = time ? time(s.c) : 1.5 + s.c.D / .5; s.g = LAB.run(1, s.T); s.tmax = LAB.T0 + s.T + .4; s.restart(); }; s.pose = () => { const t = K.clamp(s.t - LAB.T0, 0, s.T); s.now = t; s.u = t >= s.T ? 1 : s.g.at(t).s; s.end = t >= s.T - 1e-6; return s.u; }; s.clock = () => s.done ? 'finished' : s.t <= LAB.T0 ? 'ready' : 't = ' + F(s.now) + ' s'; return LAB.timed(s, s.after); };
  const nice = v => [.1, .2, .5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].map(q => [q, Math.ceil(v / q - 1e-6)]).find(q => q[1] <= 5);
  /* Force–distance picture: two rectangles. Equal areas mean equal work. */
  LAB.fd = (g, c, u, o = {}) => {
    const C = LAB.C, x = 135, y = 110, w = 620, h = 440, fx = nice(Math.max(c.D, c.h)), fy = nice(Math.max(c.W, c.E) * 1.02), x1 = fx[0] * fx[1], y1 = fy[0] * fy[1]; LAB.graph(g, x, y, w, h, { title: 'Force (N)', xl: 'distance (m)', x1, xs: fx[0], xd: fx[0] < 1 ? 1 : 0, y1, ys: fy[0], lines: [] });
    const same = Math.abs(c.W - c.E) < .01; const box = (F0, D0, col, name) => { const W = D0 * u / x1 * w, H = F0 / y1 * h; g.globalAlpha = .55; g.fillStyle = col; g.fillRect(x, y + h - H, W, H); g.globalAlpha = 1; g.strokeStyle = col; g.lineWidth = 5; g.strokeRect(x, y + h - H, W, H); if (W > 20) LAB.txt(g, name, Math.min(x + W + 14, x + w - (same ? 215 : 120)), y + h - H + 26, 34, col, 750, 'left'); }; box(c.W, c.h, C.K, same ? '' : 'load'); box(c.E, c.D, C.H, same ? 'effort = load' : 'effort');
    LAB.big(g, 975, 100, 'EFFORT', o.hide ? '? N' : LAB.N(c.E), C.H); LAB.big(g, 975, 300, 'LOAD', LAB.N(c.W), C.K); LAB.big(g, 975, 500, 'WORK IN', F(c.E * c.D * u, 1) + ' J', C.P);
  };
  LAB.fdKey = (P, u) => JSON.stringify(P) + u.toFixed(3);
  LAB.ioCols = (s, x, z) => { const m = s.columns(x, z, [['Work in', 0xff3b4e, 'amber'], ['Work out', 0x2f86ff, 'cyan']]), set = m.set; m.io = (c, u) => { const a = c.E * c.D, b = c.W * c.h; set([a * u, b * u], Math.max(a, b) * 1.12); }; return m; };
  LAB.vec = a => v => v.set(a()[0], a()[1], a()[2]);
})();
/* ===== tabs/1-inclined plane ===== */
/* The same load reaches the same height straight up or along three ramps of different length. */
(function () {
  const LAB = window.LAB, F = LAB.fmt, N = LAB.N, X = .42, PATHS = [0, 2, 3, 4], NAME = { 0: 'Straight up', 2: '0.80 m ramp', 3: '1.20 m ramp', 4: '1.60 m ramp' };
  LAB.tabs.push({
    nav: 'Inclined plane', title: 'A ramp makes lifting easier', startLabel: 'Raise the load', table: true, tableTitle: 'Your results for this load', hold: 3,
    explain: 'A simple machine helps us do work with less force, or in a better direction. A ramp, or inclined plane, is a simple machine. The pull you apply is the effort. The weight you raise is the load.',
    params: [{ key: 'path', type: 'choice', label: 'Path to a height of 0.40 m', def: 0, physical: true, options: [{ v: 0, label: 'Straight up' }, { v: 2, label: '0.80 m' }, { v: 3, label: '1.20 m' }, { v: 4, label: '1.60 m' }] }, { key: 'm', type: 'range', label: 'Mass of the load', min: 10, max: 30, step: 10, fmt: v => v + ' kg', def: 20, physical: true }, { key: 'mu', type: 'choice', label: 'Wheels', def: 0, physical: true, options: [{ v: 0, label: 'No friction' }, { v: 1, label: 'With friction' }] }],
    reads: [{ k: 'e', label: 'Effort (pull)', c: 'amber' }, { k: 'd', label: 'Distance pulled', c: 'amber' }, { k: 'h', label: 'Height gained', c: 'cyan' }, { k: 'w', label: 'Work in so far', c: 'teal' }],
    steps: ['Raise 20 kg straight up. Note the effort and the distance.', 'Choose the 0.80 m ramp and raise it again. What changed?', 'Try the longer ramps. Look for a pattern in the table.', 'Switch friction on. Is the work in still equal to the work out?'],
    remember: ['A longer ramp needs a smaller effort over a longer distance.', 'Without friction: effort × distance = load × height.', 'A simple machine never saves work. With friction, the work in is larger than the work out.'],
    auto: [{ set: { path: 0, m: 20, mu: 0 }, say: 'Straight up: the effort equals the weight, 196 N.' }, { set: { path: 2, m: 20, mu: 0 }, say: 'Twice the distance: half the effort.' }, { set: { path: 4, m: 20, mu: 0 }, say: 'Four times the distance: a quarter of the effort.' }, { set: { path: 4, m: 20, mu: 1 }, say: 'Friction: extra effort, so more work in than out.' }],
    note: 'Real speed. Simplified: light trolley and cable, slow steady pull. Friction, when on, is 0.2 of the push between load and ramp.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.ramp(s, X), mon = s.display(-.80, -.72, .12), col = LAB.ioCols(s, 1.30, .02); let log = {}, key = '';
      Object.assign(s, {
        cam: LAB.view({ target: [0, .74, 0], w: 3.15, h: 1.72, wNarrow: 3.25 }), clear() { log = {}; }, manual() { log = {}; s.reset(); }, after: () => { if (s.done) log[s.P.path] = 1; },
        sync() { const k = s.P.m + '|' + s.P.mu; if (k !== key && LAB.app.mode === 'manual') log = {}; key = k; const u = s.pose(); s.c = r.set(s.P, u); col.io(s.c, u); mon.set(LAB.fdKey(s.P, u), g => LAB.fd(g, s.c, u)); },
        read() {
          const c = s.c, u = s.u, P = s.P, wi = c.E * c.D, wo = c.W * c.h;
          return { r: { e: N(c.E), d: F(c.D * u, 2) + ' m', h: F(c.h * u, 2) + ' m', w: F(wi * u, 1) + ' J' }, table: { head: ['Path', { t: 'Effort (N)', c: 'amber' }, 'Distance (m)', { t: 'Work in (J)', c: 'teal' }], rows: PATHS.map(k => { const q = r.calc({ ...P, path: k }), ok = log[k]; return [NAME[k], ok ? F(q.E, 1) : '–', F(q.D, 2), ok ? F(q.E * q.D, 1) : '–']; }) },
            verdict: s.done ? ['equation rest', `${F(c.E, 1)} N × ${F(c.D, 2)} m = ${F(wi, 1)} J`, P.mu && P.path ? `The load gained only ${F(wo, 1)} J. The other ${F(wi - wo, 1)} J was needed because of friction.` : `Load × height = ${F(c.W, 0)} N × 0.40 m = ${F(wo, 1)} J. The work in equals the work out.`] : s.t <= LAB.T0 ? ['equation', `Load = ${P.m} kg × 9.8 = ${F(c.W, 0)} N`, P.path ? `The ramp path is ${P.path} times the height. Predict the effort.` : 'Lifting straight up needs an effort equal to the load.'] : ['equation', 'Effort × distance = load × height', P.path ? 'The pull along the ramp is smaller than the weight, because the ramp holds up part of the load.' : 'The cable holds the full weight of the load.'] };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => `Load ${N(s.c.W)}`, at: LAB.vec(() => r.at.load), lift: 14 }, { cls: 'amber', pr: 6, text: () => `Effort ${N(s.c.E)}`, at: LAB.vec(() => r.at.eff), lift: 26 }, { pr: 4, text: () => s.P.path ? `Ramp path ${F(s.c.D, 2)} m` : '', at: v => { const a = s.c.a || 0, L = 1.0; v.set(X - .62 * (s.c.D || 1) * Math.cos(a), .52 - .62 * (s.c.D || 1) * Math.sin(a) - .02, .2); }, lift: -30 }, { cls: 'teal', pr: 3, text: () => `Height gained ${F(.4 * s.u, 2)} m`, at: v => v.set(X + .31, .16, .32), lift: -14 }, ...col.labels]
      }); return LAB.drive(s, P => r.calc(P));
    }
  });
})();
/* ===== tabs/2-lever ===== */
(function () {
  const LAB = window.LAB, F = LAB.fmt, N = LAB.N, X = -.52, KIND = { 1: 'Fulcrum in the middle', 2: 'Load in the middle', 3: 'Effort in the middle' };
  LAB.tabs.push({
    nav: 'Lever', title: 'A lever turns about its fulcrum', startLabel: 'Raise the load', table: true, tableTitle: 'Effort and load', hold: 3,
    explain: 'A lever is a stiff bar that turns about a fixed point, the fulcrum. The load arm is the distance from the fulcrum to the load. The effort arm is the distance from the fulcrum to the effort.',
    params: [{ key: 'k', type: 'choice', label: 'What is in the middle?', def: 1, physical: true, options: [{ v: 1, label: 'Fulcrum' }, { v: 2, label: 'Load' }, { v: 3, label: 'Effort' }] }, { key: 'm', type: 'range', label: 'Mass of the load', min: 5, max: 20, step: 5, fmt: v => v + ' kg', def: 10, physical: true }, { key: 'La', type: 'range', label: 'Load arm', min: .2, max: .8, step: .1, dec: 1, unit: 'm', def: .4, physical: true, show: s => s.P.k === 1 }, { key: 'Ea', type: 'range', label: 'Effort arm', min: .3, max: .8, step: .1, dec: 1, unit: 'm', def: .8, physical: true, show: s => s.P.k === 1 }, { key: 'Lb', type: 'range', label: 'Load arm (effort arm is 1.5 m)', min: .3, max: .9, step: .1, dec: 1, unit: 'm', def: .5, physical: true, show: s => s.P.k === 2 }, { key: 'Eb', type: 'range', label: 'Effort arm (load arm is 1.5 m)', min: .3, max: .9, step: .1, dec: 1, unit: 'm', def: .5, physical: true, show: s => s.P.k === 3 }],
    reads: [{ k: 'e', label: 'Effort', c: 'amber' }, { k: 'l', label: 'Load', c: 'cyan' }, { k: 'd', label: 'Effort moves', c: 'amber' }, { k: 'h', label: 'Load moves', c: 'cyan' }],
    steps: ['Set the load arm to 0.4 m and the effort arm to 0.8 m. Compare effort and load.', 'Move the load closer to the fulcrum. What happens to the effort?', 'Make both arms equal. What does the lever still change?', 'Put the effort in the middle. Is the effort smaller or larger than the load?'],
    remember: ['Balanced lever: effort × effort arm = load × load arm.', 'A longer effort arm means a smaller effort that moves farther.', 'With the effort in the middle, the effort is larger, but the load moves farther. Tongs and a fishing rod work this way.'],
    auto: [{ set: { k: 1, m: 10, La: .4, Ea: .8 }, say: 'The effort arm is twice the load arm: half the effort.' }, { set: { k: 1, m: 10, La: .2, Ea: .8 }, say: 'Load closer to the fulcrum: a quarter of the effort.' }, { set: { k: 2, m: 10, Lb: .5 }, say: 'Load in the middle, like a wheelbarrow.' }, { set: { k: 3, m: 5, Eb: .5 }, say: 'Effort in the middle: more force, but the load moves farther.' }],
    note: 'Real speed. Simplified: light beam, no friction, slow steady motion. The winch stays in line, so its cable is always vertical.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.lever(s, X), mon = s.display(1.20, -.40, -.20), col = LAB.ioCols(s, .92, .34);
      Object.assign(s, {
        cam: LAB.view({ target: [.03, .78, 0], w: 3.35, h: 1.80, wNarrow: 3.45 }),
        sync() {
          const u = s.pose(), c = s.c = r.set(s.P, u); col.io(c, u);
          mon.set(LAB.fdKey(s.P, u), g => {
            const C = LAB.C, one = s.P.k === 1, x0 = one ? 390 : 90, sc = one ? 350 : 400, y = 330, xL = x0 + (one ? -1 : 1) * c.a * sc, xE = x0 + c.b * sc, bar = (a, b, yy, col, t) => { g.fillStyle = col; g.fillRect(Math.min(a, b), yy - 4, Math.abs(b - a), 8); g.fillRect(a - 2, yy - 14, 4, 28); g.fillRect(b - 2, yy - 14, 4, 28); LAB.txt(g, t, (a + b) / 2, yy + 34, 36, col, 750); };
            const arrow = (x, up, col, f) => { const L = 60 + 80 * f, y1 = up ? y - 16 : y + 16; g.strokeStyle = g.fillStyle = col; g.lineWidth = 9; const d = up ? -1 : 1; g.beginPath(); g.moveTo(x, y1); g.lineTo(x, y1 + d * (L - 20)); g.stroke(); g.beginPath(); g.moveTo(x - 17, y1 + d * (L - 24)); g.lineTo(x + 17, y1 + d * (L - 24)); g.lineTo(x, y1 + d * L); g.fill(); };
            LAB.txt(g, KIND[s.P.k], 390, 60, 44, C.T, 760); g.fillStyle = '#cfd8de'; g.fillRect(one ? 90 : 70, y - 9, one ? 600 : 640, 18); g.fillStyle = C.E; g.beginPath(); g.moveTo(x0, y + 10); g.lineTo(x0 - 34, y + 76); g.lineTo(x0 + 34, y + 76); g.fill(); const mx = Math.max(c.E, c.W); arrow(xL, false, C.K, c.W / mx); arrow(xE, !one, C.H, c.E / mx);
            bar(x0, xL, 530, C.K, F(c.a, 1) + ' m'); bar(x0, xE, one ? 530 : 610, C.H, F(c.b, 1) + ' m'); LAB.big(g, 975, 80, 'EFFORT', N(c.E), C.H); LAB.big(g, 975, 270, 'LOAD', N(c.W), C.K); LAB.txt(g, 'FORCE × ARM', 975, 460, 36, C.M, 650); LAB.txt(g, F(c.E * c.b, 1) + ' N m', 975, 528, 64, C.P, 780); LAB.txt(g, 'on both sides', 975, 590, 34, C.M, 650);
          });
        },
        read() {
          const c = s.c, u = s.u, eq = `${F(c.E, 1)} N × ${F(c.b, 1)} m = ${F(c.W, 0)} N × ${F(c.a, 1)} m`, x = String(+(c.b / c.a).toFixed(1)), cmp = Math.abs(c.a - c.b) < 1e-6 ? 'Equal arms: equal forces. The lever only changes the direction of the force.' : c.b > c.a ? `The effort arm is ${x} times the load arm, so the effort is ${x} times smaller, but it moves farther.` : 'The effort arm is shorter, so the effort is larger than the load. In return, the load moves farther and faster.';
          return { r: { e: N(c.E), l: N(c.W), d: F(c.D * u, 2) + ' m', h: F(c.h * u, 2) + ' m' }, table: { head: ['', 'Force (N)', 'Arm (m)', 'Moved (m)', { t: 'Work (J)', c: 'teal' }], rows: [['Effort', F(c.E, 1), F(c.b, 1), F(c.D * u, 3), F(c.E * c.D * u, 1)], ['Load', F(c.W, 1), F(c.a, 1), F(c.h * u, 3), F(c.W * c.h * u, 1)]] }, verdict: [s.done ? 'equation rest' : 'equation', eq, s.t <= LAB.T0 && !s.done ? 'Effort × effort arm = load × load arm. Which side will move farther?' : cmp] };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => `Load ${N(s.c.W)}`, at: LAB.vec(() => r.at.load), lift: -62 }, { cls: 'amber', pr: 8, text: () => `Effort ${N(s.c.E)}`, at: LAB.vec(() => r.at.eff), lift: 10 }, { cls: 'gold', pr: 6, text: 'Fulcrum', at: LAB.vec(() => r.at.piv), lift: -10 }, ...col.labels]
      }); return LAB.drive(s, P => r.calc(P), c => 3.4);
    }
  });
})();
/* ===== tabs/3-pulley ===== */
(function () {
  const LAB = window.LAB, F = LAB.fmt, N = LAB.N, X = -.05, NAME = { 1: 'One fixed pulley', 2: 'Fixed + movable', 4: 'Block and tackle' };
  LAB.tabs.push({
    nav: 'Pulley', title: 'Pulleys share the load', startLabel: 'Pull the rope', table: true, tableTitle: 'Your results for this load', hold: 3,
    explain: 'A fixed pulley changes the direction of the pull: you pull down and the load goes up. A movable pulley hangs in the rope, so more than one part of the rope holds up the load.',
    params: [{ key: 'n', type: 'choice', label: 'Pulley system', def: 1, physical: true, options: [{ v: 1, label: 'One fixed' }, { v: 2, label: 'Fixed + movable' }, { v: 4, label: 'Block and tackle' }] }, { key: 'm', type: 'range', label: 'Mass of the load', min: 5, max: 20, step: 5, fmt: v => v + ' kg', def: 20, physical: true }],
    reads: [{ k: 'n', label: 'Rope parts holding the load' }, { k: 'e', label: 'Effort', c: 'amber' }, { k: 'd', label: 'Rope pulled', c: 'amber' }, { k: 'h', label: 'Load raised', c: 'cyan' }],
    steps: ['Pull with one fixed pulley. Is the effort smaller than the load?', 'Add a movable pulley. Count the rope parts that hold up the load.', 'Use the block and tackle. How far does your hand grip move now?', 'Follow the red marks on the rope. Which part moves fastest?'],
    remember: ['One fixed pulley changes only the direction of the force.', 'Effort = load ÷ number of rope parts holding the load.', 'With 4 rope parts you pull 4 times as much rope. The work is the same.'],
    auto: [{ set: { n: 1, m: 20 }, say: 'One fixed pulley: same force, but you pull down.' }, { set: { n: 2, m: 20 }, say: 'Two rope parts share the load: half the effort.' }, { set: { n: 4, m: 20 }, say: 'Four rope parts: a quarter of the effort, four times the rope.' }],
    note: 'Real speed. Simplified: light pulleys, no friction, and a rope that does not stretch.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.pulley(s, X), mon = s.display(1.02, -.36, -.16), col = LAB.ioCols(s, -1.22, .0); let log = {}, key = 0;
      Object.assign(s, {
        cam: LAB.view({ target: [-.04, .96, 0], w: 3.0, h: 2.06, wNarrow: 3.05 }), clear() { log = {}; }, manual() { log = {}; s.reset(); }, after: () => { if (s.done) log[s.P.n] = 1; },
        sync() { if (key !== s.P.m && LAB.app.mode === 'manual') log = {}; key = s.P.m; const u = s.pose(); s.c = r.set(s.P, u); col.io(s.c, u); mon.set(LAB.fdKey(s.P, u), g => LAB.fd(g, s.c, u)); },
        read() {
          const c = s.c, u = s.u, n = s.P.n; return { r: { n: String(n), e: N(c.E), d: F(c.D * u, 2) + ' m', h: F(c.h * u, 2) + ' m' }, table: { head: ['Pulleys', 'Rope parts', { t: 'Effort (N)', c: 'amber' }, 'Rope pulled (m)', { t: 'Work in (J)', c: 'teal' }], rows: [1, 2, 4].map(k => { const q = r.calc({ m: s.P.m, n: k }), ok = log[k]; return [NAME[k], String(k), ok ? F(q.E, 1) : '–', ok ? F(q.D, 2) : '–', ok ? F(q.E * q.D, 1) : '–']; }) },
            verdict: s.done ? ['equation rest', `${F(c.E, 1)} N × ${F(c.D, 2)} m = ${F(c.W, 0)} N × 0.30 m`, n === 1 ? 'The effort equals the load. The fixed pulley only lets you pull down instead of up.' : `Each rope part carries ${N(c.E)}. The effort is ${n} times smaller and the rope moves ${n} times as far.`] : ['equation', `Effort = ${F(c.W, 0)} N ÷ ${n} = ${N(c.E)}`, s.t <= LAB.T0 ? 'How much rope must be pulled to raise the load by 0.30 m?' : n === 1 ? 'One rope part holds the whole load.' : `${n} rope parts hold the load together.`] };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => `Load ${N(s.c.W)}`, at: LAB.vec(() => r.at.load), lift: -60 }, { cls: 'amber', pr: 8, text: () => `Effort ${N(s.c.E)}`, at: LAB.vec(() => r.at.eff), lift: 14 }, { pr: 5, text: 'Fixed pulley', at: v => v.set(X, 1.88, .02), lift: 4 }, { cls: 'gold', pr: 5, text: () => s.P.n > 1 ? 'Movable' : '', at: v => v.set(X + (s.P.n === 2 ? -.02 : -.05), s.c.yc - .03, .02), lift: 0 }, ...[0, 1, 2, 3].map(i => ({ pr: 9, text: () => s.P.n > i && r.at.str[i] !== undefined ? String(i + 1) : '', at: v => v.set(r.at.str[i], s.P.n === 1 ? 1.12 : 1.22, .01), lift: -8 })), ...col.labels]
      }); return LAB.drive(s, P => r.calc(P));
    }
  });
})();
/* ===== tabs/4-wheel and axle ===== */
(function () {
  const LAB = window.LAB, F = LAB.fmt, N = LAB.N, X = -.34, cm = v => F(v * 100, 0) + ' cm';
  LAB.tabs.push({
    nav: 'Wheel and axle', title: 'A big wheel turns a small axle', startLabel: 'Pull the rope', table: true, tableTitle: 'Effort and load', hold: 3,
    explain: 'The wheel and the axle are fixed together, so they turn together. A rope on the wheel pulls down. A rope on the axle winds up and raises the load.',
    params: [{ key: 'R', type: 'choice', label: 'Wheel radius', def: .3, physical: true, options: [.2, .3, .4].map(v => ({ v, label: cm(v) })) }, { key: 'r', type: 'choice', label: 'Axle radius', def: .10, physical: true, options: [.05, .10].map(v => ({ v, label: cm(v) })) }, { key: 'm', type: 'range', label: 'Mass of the load', min: 5, max: 20, step: 5, fmt: v => v + ' kg', def: 10, physical: true }],
    reads: [{ k: 'e', label: 'Effort on the wheel', c: 'amber' }, { k: 'l', label: 'Load on the axle', c: 'cyan' }, { k: 'd', label: 'Rope pulled', c: 'amber' }, { k: 't', label: 'Turns made' }],
    steps: ['Use the 20 cm wheel and the 10 cm axle. Compare effort and load.', 'Choose the 40 cm wheel. Predict the effort, then test it.', 'Now use the 5 cm axle. Why does the wheel need more turns?', 'Compare the rope pulled with the height of the load.'],
    remember: ['Effort × wheel radius = load × axle radius.', 'In one turn, the wheel rope moves farther than the axle rope.', 'A steering wheel, a tap and a screwdriver handle work this way.'],
    auto: [{ set: { R: .2, r: .10, m: 10 }, say: 'The wheel radius is twice the axle radius: half the effort.' }, { set: { R: .4, r: .10, m: 10 }, say: 'A bigger wheel: a quarter of the effort.' }, { set: { R: .4, r: .05, m: 10 }, say: 'A thinner axle: one eighth of the effort, but more turns.' }],
    note: 'Real speed. Simplified: no friction, light ropes, slow steady motion. The radius is measured to the rope.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.wheel(s, X), mon = s.display(1.02, -.36, -.16), col = LAB.ioCols(s, -1.26, .0);
      Object.assign(s, {
        cam: LAB.view({ target: [-.04, .80, 0], w: 3.0, h: 1.80, wNarrow: 3.1, dir: [.10, .13, 1] }),
        sync() {
          const u = s.pose(), c = s.c = r.set(s.P, u); col.io(c, u);
          mon.set(LAB.fdKey(s.P, u), g => {
            const C = LAB.C, k = 520, cx = 390, cy = 320, R = s.P.R * k, q = s.P.r * k, a = c.a; g.lineWidth = 9; g.strokeStyle = '#8fa3b0'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); for (let i = 0; i < 6; i++) { const w = a + i * Math.PI / 3; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + q * Math.cos(w), cy + q * Math.sin(w)); g.lineTo(cx + R * Math.cos(w), cy + R * Math.sin(w)); g.stroke(); } g.fillStyle = '#2a5f9e'; g.beginPath(); g.arc(cx, cy, q, 0, 7); g.fill();
            const line = (x, col, t, al) => { g.strokeStyle = g.fillStyle = col; g.lineWidth = 7; g.beginPath(); g.moveTo(x, cy); g.lineTo(x, 590); g.stroke(); g.beginPath(); g.moveTo(x - 16, 584); g.lineTo(x + 16, 584); g.lineTo(x, 616); g.fill(); LAB.txt(g, t, x + (al === 'left' ? 24 : -24), 575, 38, col, 750, al); }; line(cx + R, C.H, 'effort', 'left'); line(cx - q, C.K, 'load', 'right'); g.strokeStyle = C.H; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + R, cy); g.stroke(); g.strokeStyle = C.T; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - q, cy); g.stroke(); LAB.txt(g, cm(s.P.R), cx + (R + q) / 2, cy - 28, 38, C.T, 780); LAB.txt(g, 'axle ' + cm(s.P.r), cx, cy - q - 30, 34, C.T, 700);
            LAB.big(g, 975, 90, 'EFFORT', N(c.E), C.H); LAB.big(g, 975, 290, 'LOAD', N(c.W), C.K); LAB.big(g, 975, 490, 'WORK IN', F(c.E * c.D * u, 1) + ' J', C.P);
          });
        },
        read() {
          const c = s.c, u = s.u, P = s.P, k = P.R / P.r; return { r: { e: N(c.E), l: N(c.W), d: F(c.D * u, 2) + ' m', t: F(c.turns * u, 2) }, table: { head: ['', 'Force (N)', 'Radius (cm)', 'Moved (m)', { t: 'Work (J)', c: 'teal' }], rows: [['Effort', F(c.E, 1), F(P.R * 100, 0), F(c.D * u, 2), F(c.E * c.D * u, 1)], ['Load', F(c.W, 1), F(P.r * 100, 0), F(c.h * u, 2), F(c.W * c.h * u, 1)]] },
            verdict: [s.done ? 'equation rest' : 'equation', `${F(c.E, 2)} N × ${F(P.R * 100, 0)} cm = ${F(c.W, 0)} N × ${F(P.r * 100, 0)} cm`, s.done ? `The wheel is ${F(k, 0)} times as wide as the axle: ${F(k, 0)} times less effort, ${F(k, 0)} times more rope.` : s.t <= LAB.T0 ? 'Effort × wheel radius = load × axle radius. How much rope will you pull to raise the load by 0.40 m?' : 'Both ropes move together, but the rope on the larger circle moves farther.'] };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => `Load ${N(s.c.W)}`, at: LAB.vec(() => r.at.load), lift: -58 }, { cls: 'amber', pr: 8, text: () => `Effort ${N(s.c.E)}`, at: LAB.vec(() => r.at.eff), lift: -10 }, { pr: 5, text: () => `Wheel ${cm(s.P.R)}`, at: LAB.vec(() => r.at.R), lift: 12 }, { cls: 'gold', pr: 4, text: () => `Axle ${cm(s.P.r)}`, at: LAB.vec(() => r.at.r), lift: 6 }, ...col.labels]
      }); return LAB.drive(s, P => r.calc(P), c => 1.5 + c.D / .6);
    }
  });
})();
/* ===== tabs/5-wedge and screw ===== */
(function () {
  const LAB = window.LAB, F = LAB.fmt, N = LAB.N, X = -.12;
  LAB.tabs.push({
    nav: 'Wedge and screw', title: 'Inclined planes that move', startLabel: 'Start the machine', table: true, tableTitle: 'Effort and load', hold: 3,
    explain: 'A wedge is an inclined plane that you push under or into something. A screw is an inclined plane wrapped around a rod: each turn moves the load by one pitch, the gap between two threads.',
    params: [{ key: 'q', type: 'choice', label: 'Machine', def: 1, physical: true, options: [{ v: 1, label: 'Wedge' }, { v: 2, label: 'Screw jack' }] }, { key: 'k', type: 'choice', label: 'Wedge slope (rise : length)', def: 2, physical: true, show: s => s.P.q === 1, options: [{ v: 2, label: 'Thick 1 : 2' }, { v: 3, label: 'Medium 1 : 3' }, { v: 4, label: 'Thin 1 : 4' }] }, { key: 'm', type: 'range', label: 'Mass of the load', min: 10, max: 40, step: 10, fmt: v => v + ' kg', def: 20, physical: true, show: s => s.P.q === 1 }, { key: 'M', type: 'range', label: 'Mass of the load', min: 50, max: 200, step: 50, fmt: v => v + ' kg', def: 200, physical: true, show: s => s.P.q === 2 }, { key: 'R', type: 'range', label: 'Handle length', min: .2, max: .4, step: .1, dec: 1, unit: 'm', def: .3, physical: true, show: s => s.P.q === 2 }, { key: 'p', type: 'choice', label: 'Pitch of the screw', def: 20, physical: true, show: s => s.P.q === 2, options: [{ v: 20, label: '20 mm' }, { v: 10, label: '10 mm' }] }],
    reads: [{ k: 'e', label: 'Effort', c: 'amber' }, { k: 'l', label: 'Load', c: 'cyan' }, { k: 'd', label: 'Effort moves', c: 'amber' }, { k: 'h', label: 'Load rises', c: 'cyan' }],
    steps: ['Push the thick wedge under the load. Then try the thin one.', 'Which wedge needs less effort? Which must move farther?', 'Switch to the screw jack. Raise 200 kg and read the effort.', 'Choose the 10 mm pitch. How do the turns and the effort change?'],
    remember: ['A thin wedge needs less effort, but must be pushed farther.', 'One turn of a screw raises the load by one pitch.', 'Real screws have a lot of friction. They need more effort, but the load does not slide back down.'],
    auto: [{ set: { q: 1, k: 2, m: 20 }, say: 'Thick wedge: half the effort, twice the distance.' }, { set: { q: 1, k: 4, m: 20 }, say: 'Thin wedge: a quarter of the effort, four times the distance.' }, { set: { q: 2, M: 200, R: .3, p: 20 }, say: 'Screw jack: about 21 N raises 1960 N.' }, { set: { q: 2, M: 200, R: .3, p: 10 }, say: 'Half the pitch: half the effort, twice the turns.' }],
    note: 'Real speed. Simplified: no friction, slow steady motion. The effort on the jack always acts along the circle of the handle.',
    build() {
      const s = LAB.stage(), a = LAB.rigs.wedge(s, X), b = LAB.rigs.jack(s, X - .20), mon = s.display(1.16, -.44, -.18), col = LAB.ioCols(s, .84, .20), rig = () => s.P.q === 1 ? a : b;
      Object.assign(s, {
        cam: LAB.view({ target: [.05, .71, 0], w: 2.95, h: 1.68, wNarrow: 3.1, dir: [-.10, .20, 1] }),
        sync() {
          const u = s.pose(), one = s.P.q === 1; a.g.visible = one; b.g.visible = !one; const c = s.c = rig().set(s.P, u); col.io(c, u);
          mon.set(LAB.fdKey(s.P, u), g => {
            if (one) { LAB.fd(g, c, u); return; } const C = LAB.C, x = 90, y = 470, w = 560, h = s.P.p === 20 ? 220 : 110, f = c.now === c.turns ? 1 : c.now % 1; LAB.txt(g, 'One turn, rolled out flat', 380, 60, 44, C.T, 760); g.fillStyle = '#2b4456'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y - h); g.fill(); g.strokeStyle = C.E; g.lineWidth = 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y - h); g.stroke(); g.fillStyle = C.K; g.fillRect(x + w * f - 24, y - h * f - 54, 48, 48);
            LAB.txt(g, `once round the handle circle: ${F(2 * Math.PI * s.P.R, 2)} m`, x + w / 2, y + 40, 34, C.H, 700); LAB.txt(g, s.P.p + ' mm', x + w + 14, y - h / 2, 36, C.K, 750, 'left'); LAB.txt(g, 'not to scale', x + w / 2, y + 90, 30, C.M, 600); LAB.txt(g, `turn ${F(c.now, 1)} of ${F(c.turns, 0)}`, x + w / 2, 640, 46, C.T, 760);
            LAB.big(g, 1000, 90, 'EFFORT', N(c.E), C.H); LAB.big(g, 1000, 290, 'LOAD', N(c.W), C.K); LAB.big(g, 1000, 490, 'WORK IN', F(c.E * c.D * u, 1) + ' J', C.P);
          });
        },
        read() {
          const c = s.c, u = s.u, P = s.P, one = P.q === 1, w = F(c.W * c.h, 1);
          return { r: { e: N(c.E), l: N(c.W), d: F(c.D * u, 2) + ' m', h: F(c.h * u * 100, 1) + ' cm' }, table: { head: ['', 'Force (N)', 'Moved (m)', { t: 'Work (J)', c: 'teal' }], rows: [['Effort', F(c.E, 1), F(c.D * u, 3), F(c.E * c.D * u, 1)], ['Load', F(c.W, 1), F(c.h * u, 3), F(c.W * c.h * u, 1)]] },
            verdict: s.done ? ['equation rest', `Work in = work out = ${w} J`, one ? `${F(c.E, 1)} N × ${F(c.D, 2)} m = ${F(c.W, 0)} N × 0.12 m. The wedge moved ${P.k} times as far as the load.` : `The hand moved ${F(c.D, 1)} m in ${F(c.turns, 0)} turns, and the load rose only 6 cm. That is why the effort is so small.`] : one ? ['equation', `Effort = load ÷ ${P.k} = ${N(c.E)}`, s.t <= LAB.T0 ? 'The wedge will raise the load by 12 cm. How far must it be pushed?' : 'The wedge moves sideways. Its slope pushes the load up.'] : ['equation', 'Effort × circle = load × pitch', s.t <= LAB.T0 ? `One turn moves the hand ${F(2 * Math.PI * P.R, 2)} m and raises the load ${P.p} mm.` : 'The thread is a long, gentle ramp that turns under the load.'] };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => `Load ${N(s.c.W)}`, at: LAB.vec(() => rig().at.load), lift: 12 }, { cls: 'amber', pr: 8, text: () => `Effort ${N(s.c.E)}`, at: LAB.vec(() => rig().at.eff), lift: 30 }, { cls: 'gold', pr: 5, text: () => s.P.q === 1 ? 'Wedge' : 'Screw', at: LAB.vec(() => s.P.q === 1 ? a.at.w : b.at.s), get lift() { return s.P.q === 1 ? -40 : -10; } }, ...col.labels]
      }); return LAB.drive(s, P => (P.q === 1 ? a : b).calc(P), c => c.turns ? 1.2 + c.turns * 1.35 : 1.5 + c.D / .16);
    }
  });
})();
/* ===== tabs/6-challenge ===== */
/* Five missions, one on each kind of machine. */
(function () {
  const LAB = window.LAB, K = LAB.kit, F = LAB.fmt, N = LAB.N, C = LAB.C, got = new Set();
  const MIS = {
    1: { n: 'The weak winch', rig: 'ramp', q: 'The winch pulls with at most 100 N. The load weighs 294 N. Choose the shortest ramp that works.', fix: { m: 30, mu: 0 }, use: 'path', ok: P => P.path === 3, bad: (P, c) => P.path === 4 ? 'This ramp works, but a shorter one works too.' : `This ramp needs ${N(c.E)}. That is more than 100 N, so the winch would stop.`, hint: 'Effort = load × height ÷ ramp path.', eff: '294 N × 0.40 m ÷ 1.20 m = 98 N. That is just below 100 N.' },
    2: { n: 'Balance the lever', rig: 'lever', q: 'You push with 49 N. The load is 98 N at 0.3 m from the fulcrum. Set the effort arm.', fix: { k: 1, m: 10, La: .3 }, use: 'Ea', ok: P => Math.abs(P.Ea - .6) < .01, bad: (P, c) => `This arm needs ${N(c.E)}. Make the effort arm ${c.E > 49 ? 'longer' : 'shorter'}.`, hint: 'Effort × effort arm = load × load arm.', eff: '98 N × 0.3 m ÷ 49 N = 0.6 m.' },
    3: { n: 'How much rope?', rig: 'pulley', q: 'Four rope parts hold the load. It must rise 0.30 m. How much rope must you pull?', fix: { n: 4, m: 20 }, ans: ['a3', 1.2], hint: 'Each of the 4 rope parts must get 0.30 m shorter.', eff: '4 × 0.30 m = 1.20 m of rope.' },
    4: { n: 'Mystery load', rig: 'wheel', q: 'The wheel radius is 40 cm, the axle radius is 10 cm. The effort is 36.75 N. What is the mass of the load?', fix: { R: .4, r: .10, m: 15 }, ans: ['a4', 15], hint: 'Load = effort × wheel radius ÷ axle radius. Then divide by 9.8.', eff: '36.75 N × 40 ÷ 10 = 147 N, and 147 ÷ 9.8 = 15 kg.' },
    5: { n: 'Pick the wedge', rig: 'wedge', q: 'The ram pushes with at most 60 N. The load weighs 196 N. Which wedge can it push under the load?', fix: { m: 20 }, use: 'k', ok: P => P.k === 4, bad: (P, c) => `This wedge needs ${N(c.E)}. That is more than 60 N.`, hint: 'Effort = load × rise ÷ length.', eff: '196 N ÷ 4 = 49 N. The thin 1 : 4 wedge works.' }
  };
  LAB.tabs.push({
    nav: 'Challenge', title: 'Choose the right machine', startLabel: 'Test it', pips: 5, hold: 3, explain: 'Each mission uses a machine you know. Work out the answer first, then test it.',
    params: [{ key: 'q', type: 'choice', label: 'Mission', def: 1, physical: true, options: [1, 2, 3, 4, 5].map(v => ({ v, label: String(v) })) }, { key: 'path', type: 'choice', label: 'Ramp path', def: 2, physical: true, show: s => s.P.q === 1, options: [{ v: 2, label: '0.80 m' }, { v: 3, label: '1.20 m' }, { v: 4, label: '1.60 m' }] }, { key: 'Ea', type: 'range', label: 'Effort arm', min: .3, max: .8, step: .1, dec: 1, unit: 'm', def: .3, physical: true, show: s => s.P.q === 2 }, { key: 'a3', type: 'range', label: 'Your answer: rope pulled', min: .3, max: 1.5, step: .1, dec: 1, unit: 'm', def: .3, show: s => s.P.q === 3 }, { key: 'a4', type: 'range', label: 'Your answer: mass', min: 5, max: 20, step: 1, fmt: v => v + ' kg', def: 5, show: s => s.P.q === 4 }, { key: 'k', type: 'choice', label: 'Wedge slope (rise : length)', def: 2, physical: true, show: s => s.P.q === 5, options: [{ v: 2, label: '1 : 2' }, { v: 3, label: '1 : 3' }, { v: 4, label: '1 : 4' }] }, { key: 'chk', type: 'pad', label: 'Check', show: s => !!s.M().ans, options: [{ v: 'check', label: 'Check my answer' }] }, { key: 'go', type: 'pad', label: 'Continue', options: [{ v: 'next', label: 'Next mission' }] }],
    reads: [{ k: 'l', label: 'Load', c: 'cyan' }, { k: 'e', label: 'Effort', c: 'amber' }, { k: 'd', label: 'Effort moves', c: 'amber' }, { k: 'h', label: 'Load rises', c: 'cyan' }],
    steps: ['Read the mission in the box below.', 'Work out the answer on paper.', 'Set your choice and press “Test it”.', 'In missions 3 and 4, set your answer and check it. Then test it on the machine.'],
    remember: ['Every simple machine: less force means more distance.', 'Without friction, the work in equals the work out.', 'The six simple machines: inclined plane, lever, pulley, wheel and axle, wedge and screw.'],
    auto: [{ set: { q: 1, path: 2 }, say: 'This ramp needs 147 N: too much for a 100 N winch.' }, { set: { q: 1, path: 3 }, say: 'The 1.20 m ramp needs 98 N. It works.' }, { set: { q: 2, Ea: .6 }, say: 'Half the force needs twice the arm.' }, { set: { q: 3 }, say: 'How much rope must be pulled?' }, { set: { q: 4 }, say: 'Can you find the mass from the effort?' }, { set: { q: 5, k: 4 }, say: 'The thin wedge needs only 49 N.' }],
    note: 'Real speed. Simplified: no friction, light machine parts, slow steady motion. g = 9.8 m/s².',
    build() {
      const s = LAB.stage(), X0 = { ramp: .32, lever: -.42, pulley: -.15, wheel: -.38, wedge: -.12 }, made = {}, mon = s.display(1.14, -.52, -.18), cur = () => { const n = s.M().rig; return made[n] || (made[n] = LAB.rigs[n](s, X0[n])); };
      s.M = () => MIS[s.P.q]; const par = P => ({ ...P, ...MIS[P.q].fix, sealed: hidL() }), fe = c => s.P.q === 4 ? F(c.E, 2) + ' N' : N(c.E), hidL = () => s.P.q === 4 && s.res !== true, hidD = () => s.P.q === 3 && s.res !== true && !s.done;
      Object.assign(s, {
        passed: () => got, cam: LAB.view({ target: [0, .82, 0], w: 3.2, h: 1.96, wNarrow: 3.25 }), fresh() { Object.assign(s.P, { path: 2, Ea: .3, a3: .3, a4: 5, k: 2 }); s.reset(); }, manual() { s.fresh(); }, onParam(k) { if (k === 'q') s.fresh(); if (k[0] === 'a') s.res = null; },
        action(k, a) { if (a === 'next') { s.P.q = s.P.q % 5 + 1; s.fresh(); return 'stop'; } const [key, v] = s.M().ans; s.res = Math.abs(s.P[key] - v) < .01; if (s.res) got.add(s.P.q); },
        after: () => { const m = s.M(); if (s.done && m.ok && s.res === null) { s.res = m.ok(s.P); if (s.res && LAB.app.mode === 'manual') got.add(s.P.q); } },
        sync() {
          const u = s.pose(), r = cur(); Object.entries(made).forEach(([n, o]) => { o.g.visible = o === r; }); const c = s.c = r.set(par(s.P), u); s.rig = r; s.P.q === 1 ? mon.place(-.84, -.74, .12) : mon.place(1.14, -.52, -.18);
          mon.set([s.P.q, s.res, hidL(), hidD(), LAB.fdKey(s.P, u)].join(), (g, W) => { const m = s.M(); LAB.txt(g, `Mission ${s.P.q}: ${m.n}`, W / 2, 64, 54, C.T, 780); LAB.big(g, W * .27, 190, 'LOAD', hidL() ? '? N' : N(c.W), C.K); LAB.big(g, W * .73, 190, 'EFFORT', fe(c), C.H); LAB.big(g, W * .27, 400, 'LOAD RISES', F(c.h * u, 2) + ' m', C.K); LAB.big(g, W * .73, 400, 'EFFORT MOVES', hidD() ? '? m' : F(c.D * u, 2) + ' m', C.H); if (s.res !== null && (s.res || s.done || m.ans)) LAB.txt(g, s.res ? 'CORRECT' : 'TRY AGAIN', W / 2, 620, 64, s.res ? '#7fe0a0' : C.E, 800); });
        },
        read() {
          const m = s.M(), c = s.c, u = s.u; let w = ['equation', `Mission ${s.P.q}: ${m.n}`, m.q]; if (s.res === true) w = ['equation rest', `Mission ${s.P.q} complete`, m.eff]; else if (s.res === false) w = ['equation', 'Not yet', (m.bad ? m.bad(s.P, c) + ' ' : '') + m.hint];
          return { r: { l: hidL() ? '?' : N(c.W), e: fe(c), d: hidD() ? '?' : F(c.D * u, 2) + ' m', h: F(c.h * u, 2) + ' m' }, verdict: w };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => hidL() ? 'Load ?' : `Load ${N(s.c.W)}`, at: LAB.vec(() => s.rig.at.load), lift: 14 }, { cls: 'amber', pr: 8, text: () => `Effort ${fe(s.c)}`, at: LAB.vec(() => s.rig.at.eff), lift: 18 }]
      }); LAB.drive(s, P => { s.res = null; const n = MIS[P.q].rig; return (made[n] || (made[n] = LAB.rigs[n](s, X0[n]))).calc(par(P)); }, c => s.P.q === 2 ? 3.2 : s.P.q === 5 ? 1.5 + c.D / .16 : 1.5 + c.D / .5); return s;
    }
  });
})();
/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['ramp', 'lever', 'pulley', 'axle', 'wedge', 'challenge'];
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
    const m = $('msg'); m.hidden = false; m.textContent = 'Setting up the workshop…';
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
