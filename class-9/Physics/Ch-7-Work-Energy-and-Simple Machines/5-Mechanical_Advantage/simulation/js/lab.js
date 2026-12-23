/* Mechanical Advantage lab. Needs three.js r128 (three.min.js). Includes three.js r128 example add-ons (MIT). */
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
      l_crow: dark(1200, 72, 'PRY BAR   50 – 150 kg', 44), l_tilt: dark(1200, 72, 'ADJUSTABLE RAMP   1.20 m PATH', 44), l_crane: dark(1200, 72, 'PULLEY CRANE   0 – 20 kg', 44), l_combo: dark(1200, 72, 'LEVER + PULLEYS', 44), l_A: plate(190, 256, '#12181f', 'A', 190, '#ffc24a'), l_B: plate(190, 256, '#12181f', 'B', 190, '#ffc24a'), l_C: plate(190, 256, '#12181f', 'C', 190, '#ffc24a'),
      l_5kg: plate(256, 103, '#12181f', '5 kg', 84, '#ffffff'), l_10kg: plate(480, 100, '#12181f', '10 kg', 84, '#ffffff'), l_50kg: plate(480, 102, '#12181f', '50 kg', 88, '#ffffff'), hscale: scale(0, .84), wscale: scale(0, .56), jscale: scale(0, .56),
      l_bar: print(2048, 30, (g, W, H) => { g.fillStyle = '#e9edf0'; g.fillRect(0, 0, W, H); for (let i = 0; i <= 150; i++) { const t = i % 10 === 0; g.fillStyle = t ? '#b01030' : '#26323c'; g.fillRect(i / 150 * W - (t ? 2 : 1), 0, t ? 4 : 2, H * (t ? .95 : i % 5 ? .4 : .65)); } })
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
/* ===== models/station ===== */
/* The polar station, the stage, the shared instruments and the machines. Lengths are in metres; the stage top is y = 0. */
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
     All use the ideal rule E × D = W × h, except the crane when its pulleys have friction. ma = W ÷ E. */
  const group = s => { const g = new T.Group(); s.root.add(g); return g; }, dev = () => { const m = K.screen(300, 208, 1.1); m.show = (e, hide) => m.set(hide ? '?' : F(e, 1), (g, W, H) => { LAB.txt(g, 'EFFORT', W / 2, 44, 36, '#93adba', 700); LAB.txt(g, hide ? '? N' : LAB.N(e), W / 2, 128, 74, '#ff8d96', 800); }); return m; };
  const winch = (s, par, kind, d) => { const g = s.add('effort', kind, [0, 0, 0], { par, swap: { dev: d } }), r = K.part('effort', 'reel'); r.position.set(-.070, .004, .061); g.add(r); g.turn = q => { r.rotation.z = q / .035; }; return g; };
  const hanger = (s, par, max = 4) => { const w = new T.Group(); par.add(w); w.add(K.part('load', 'hanger')); const ds = []; for (let i = 0; i < max; i++) { const d = K.part('load', 'disc'); d.position.y = .010 + .0288 * i; d.rotation.y = [0, .25, -.2, .12][i]; w.add(d); ds.push(d); } let can = null; const seal = () => { can = new T.Group(); const lab = K.screen(256, 128, .9), cy = (r, h, y, m) => can.add(K.mesh(new T.CylinderGeometry(r, r, h, 56), m, [0, y, 0])); lab.set('q', (g, W, H) => LAB.txt(g, '?', W / 2, H / 2 + 6, 110, '#ffd27a', 800)); const pl = new T.MeshStandardMaterial({ color: 0xd3d8db, roughness: .3 }), or = new T.MeshStandardMaterial({ color: 0xd8501a, roughness: .35 }), dk = new T.MeshStandardMaterial({ color: 0x23292f, roughness: .5, metalness: .4 }); cy(.080, .110, .070, pl); cy(.084, .014, .017, dk); cy(.084, .014, .123, dk); cy(.0815, .008, .100, or); can.add(K.mesh(new T.CylinderGeometry(.0812, .0812, .05, 24, 1, true, -.45, .9), lab, [0, .062, 0], false)); w.add(can); };
    w.mass = (m, sealed) => { ds.forEach((d, i) => { d.visible = !sealed && i < Math.round(m / 5); }); if (sealed && !can) seal(); if (can) can.visible = !!sealed; }; return w; };
  const R = LAB.rigs = {};


  /* A rope laid through straight parts and half circles, with red marks that travel with it. seg: ['l', [x,y], [x,y]] or ['a', x, y, r, from, to] */
  const ropes = (g, lines, arcs) => {
    const rr = .0042, rm = new T.MeshStandardMaterial({ color: 0xd9d2bf, roughness: .7 }), cord = Array.from({ length: lines }, () => { const c = LAB.cord(g, rr); c.material = rm; return c; }), arc = arcs.map(([r, up]) => { const m = K.mesh(new T.TorusGeometry(r, rr, 10, 40, PI).rotateZ(up ? 0 : PI), rm); g.add(m); return m; });
    const marks = new T.InstancedMesh(new T.CylinderGeometry(rr * 1.18, rr * 1.18, .016, 12), new T.MeshStandardMaterial({ color: 0xc8321f, roughness: .6 }), 80), M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), I = new T.Vector3(1, 1, 1), Y = new T.Vector3(0, 1, 0), O = new T.Vector3(); marks.frustumCulled = false; g.add(marks);
    return { arc, lay(seg) { let ci = 0, k = 0, d = .06, a0 = 0; for (const q of seg) { const L = q[0] === 'l' ? Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]) : PI * q[3]; if (q[0] === 'l') { cord[ci].visible = true; cord[ci++].set([...q[1], 0], [...q[2], 0]); }
      while (d < a0 + L && k < 80) { const t = (d - a0) / L; if (q[0] === 'l') { V.set(q[1][0] + (q[2][0] - q[1][0]) * t, q[1][1] + (q[2][1] - q[1][1]) * t, 0); Q.identity(); } else { const w = q[4] + (q[5] - q[4]) * t; V.set(q[1] + q[3] * cos(w), q[2] + q[3] * sin(w), 0); Q.setFromUnitVectors(Y, O.set(-sin(w), cos(w), 0)); } marks.setMatrixAt(k++, M.compose(V, Q, I)); d += .10; } a0 += L; } for (; ci < lines; ci++) cord[ci].visible = false; for (; k < 80; k++) marks.setMatrixAt(k, M.makeScale(0, 0, 0)); marks.instanceMatrix.needsUpdate = true; return a0; } };
  };

  /* Pry bar, 1.6 m between load and effort. a = load arm. The load rises 0.06 m. */
  R.crow = (s, X) => {
    const g = group(s), dv = dev(), H = .06, PY = .357, LEN = 1.6; s.add('crow', 'frame', [X, 0, 0], { par: g, ct: true }); const fu = s.add('crow', 'fulcrum', [X, .083, 0], { par: g }), bar = s.add('crow', 'bar', [X, PY, 0], { par: g }), tb = s.add('crow', 'table', [X, 0, 0], { par: g }), pr = s.add('crow', 'press', [X + LEN, 0, 0], { par: g, swap: { dev: dv } }), bl = [0, 1, 2].map(i => { const b = K.part('load', 'block'); b.position.y = .0665 + .0792 * i; b.scale.z = .98; tb.add(b); return b; }), ar = LAB.arrow(g), at = { load: [0, 0, 0], eff: [0, 0, 0], piv: [0, 0, 0] };
    return { g, at, H,
      calc: P => { const W = P.M * LAB.G, b = LEN - P.a; return { W, a: P.a, b, E: W * P.a / b, h: H, D: H * b / P.a, ma: b / P.a }; },
      set(P, u) { const c = this.calc(P), yl = PY + H * (u - .5), ye = PY - H * (u - .5) * c.ma, th = Math.atan2(ye - yl, LEN), C = cos(th); fu.position.x = X + P.a; bar.position.y = yl; bar.rotation.z = th; tb.position.y = yl + .020 / C + .026; pr.position.y = ye + .018 / C + .020; bl.forEach((b, i) => { b.visible = i < P.M / 50; }); dv.show(c.E); const top = pr.position.y + .185, L = Math.min(len(c.E), .30); ar.put([X + LEN, top + L, 0], [0, -1, 0], L); at.load = [X, tb.position.y + .0665 + .0792 * P.M / 50, .08]; at.eff = [X + LEN, top + L, 0]; at.piv = [X + P.a, .16, .07]; at.press = pr.position; c.yl = yl; c.ye = ye; return c; } };
  };

  /* Three levers with the same load and different arms. The load rises 0.06 m on each. */
  R.trio = (s, XS) => {
    const PY = .86, H = .06, st = ['A', 'B', 'C'].map((n, i) => { const X = XS[i], g = group(s), dv = dev(); s.add('trio', 'stand' + n, [X, 0, 0], { par: g }); const ct = K.contact('trio'), hh = new T.Group(); hh.add(ct); hh.position.x = X + [0, -.12, -.185][i]; g.add(hh); s.hide.push(hh); const beam = s.add('trio', 'beam' + n, [X, PY, 0], { par: g }), mk = () => ({ c: s.add('lever', 'clamp', [0, 0, 0], { par: g }), e: s.add('lever', 'eye', [0, 0, 0], { par: g }) }), cl = mk(), ce = mk(), hg = hanger(s, g), w = winch(s, g, 'up', dv), cable = LAB.cord(g), ar = LAB.arrow(g); return { X, g, dv, beam, cl, ce, hg, w, cable, ar, at: { load: [0, 0, 0], eff: [0, 0, 0], top: [X, 1.02, 0] } }; });
    const arms = P => [[.08, .08 * P.ka], [.16, .16], [.24, .24 / P.kc]];
    return { st, H, calc: P => arms(P).map(([a, b]) => { const W = P.m * LAB.G; return { W, a, b, E: W * a / b, h: H, D: H * b / a, ma: b / a }; }),
      set(P, u) { return this.calc(P).map((c, i) => { const o = st[i], th = -Math.asin(H / c.a * (u - .5)), C = cos(th), S = sin(th), pL = [o.X - c.a * C, PY - c.a * S], pE = [o.X + c.b * C, PY + c.b * S]; o.beam.rotation.z = th; for (const [q, p] of [[o.cl, pL], [o.ce, pE]]) { q.c.position.set(p[0], p[1], 0); q.c.rotation.z = th; q.e.position.set(p[0], p[1], 0); } o.hg.position.set(pL[0], pL[1] - .375, 0); o.hg.mass(P.m); o.w.position.set(pE[0], .146, 0); o.w.turn(c.D * u); o.cable.set([pE[0], .255, 0], [pE[0], pE[1] - .066, 0]); o.dv.show(c.E); o.ar.put([pE[0], pE[1] - .075, .025], [0, -1, 0], Math.min(len(c.E), .34)); o.at.load = [pL[0], pL[1] - .20, .09]; o.at.eff = [pE[0], .215, .07]; return c; }); } };
  };

  /* Ramp with an adjustable slope. The load is always pulled 1.20 m along it. */
  R.tilt = (s, X) => {
    const g = group(s), dv = dev(), D = 1.2, HY = .13; s.add('tilt', 'frame', [X, 0, 0], { par: g, ct: true }); const pk = new T.Group(); pk.position.set(X, HY, 0); g.add(pk); pk.add(K.part('tilt', 'plank')); const tr = K.part('ramp', 'trolley'); pk.add(tr); const wh = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const w = K.part('ramp', 'wheel'); w.position.set(a * .08, .028, b * .082); tr.add(w); return w; }), sl = [0, 1, 2].map(i => { const b = K.part('load', 'slab'); b.position.y = .058 + .0445 * i; tr.add(b); return b; }), wn = winch(s, pk, 'side', dv); wn.position.set(1.84, .085, 0); const cable = LAB.cord(pk), ar = LAB.arrow(pk), ou = s.add('tilt', 'outer', [X + .87, .115, 0], { par: g }), inn = s.add('tilt', 'inner', [0, 0, 0], { par: g }), at = { load: [0, 0, 0], eff: [0, 0, 0] };
    return { g, at, D,
      calc: P => { const W = P.m * LAB.G; return { W, E: W * P.h / D, h: P.h, D, ma: D / P.h, th: Math.asin(P.h / D) }; },
      set(P, u) { const c = this.calc(P), th = c.th, C = cos(th), S = sin(th), q = .20 + D * u, W = (a, b, z = 0) => [X + a * C - b * S, HY + a * S + b * C, z]; pk.rotation.z = th; tr.position.set(q, .0365, 0); wh.forEach(w => { w.rotation.z = -D * u / .028; }); sl.forEach((b, i) => { b.visible = i < P.m / 10; }); cable.set([q + .15, .0865, 0], [1.688, .085, 0]); wn.turn(D * u); dv.show(c.E, P.hideE); ar.put([q + .15, .0865, .035], [1, 0, 0], Math.min(len(c.E), Math.max(.09, 1.67 - q - .15)));
        const t = W(1.20, -.058), dx = t[0] - X - .87, dy = t[1] - .115, f = Math.atan2(dy, dx); ou.rotation.z = f; inn.position.set(...t); inn.rotation.z = f; at.load = W(q, .10 + .0445 * P.m / 10, .1); at.eff = W(q + .27, .11, .04); at.end = W(1.4, .02, 0); at.low = W(.2, .02, 0); at.mid = W(.72, .0, .2); return c; } };
  };

  /* Pulley crane with n = 1, 2, 4 or 6 rope parts. Each pulley passes on the fraction f of the rope force. The load rises 0.20 m. */
  R.crane = (s, X) => {
    const g = group(s), dv = dev(), H = .20, FY = 1.66, UY = 1.50, r = .055, RR = .15; s.add('crane', 'frame', [X, 0, 0], { par: g, ct: true }); s.add('pulley', 'hang', [X, FY, 0], { par: g }); const big = s.add('pulley', 'big', [X, FY, 0], { par: g }), Us = [0, 1].map(i => ({ h: s.add('pulley', 'hang2', [X - .315 - .22 * i, UY, 0], { par: g }), p: s.add('pulley', 'small', [X - .315 - .22 * i, UY, 0], { par: g }) })), Ls = [0, 1, 2].map(() => s.add('pulley', 'small', [0, 0, 0], { par: g })), yk = [1, 2, 3].map(i => s.add('crane', 'yoke' + i, [0, 0, 0], { par: g })), an = s.add('pulley', 'anchor', [0, 1.785, 0], { par: g }), grip = s.add('pulley', 'grip', [X + RR, 1, 0], { par: g, swap: { dev: dv } }), hg = hanger(s, g), ar = LAB.arrow(g), rp = ropes(g, 7, [[RR, 1], [r, 1], [r, 1], [r, 0], [r, 0], [r, 0]]), at = { load: [0, 0, 0], eff: [0, 0, 0], str: [] };
    return { g, at, H,
      calc: P => { const W = P.m * LAB.G; let ma = 0; for (let k = 1; k <= P.n; k++) ma += Math.pow(P.f, k); return { W, E: W / ma, h: H, D: H * P.n, ma, ideal: P.n, eta: ma / P.n }; },
      set(P, u) { const c = this.calc(P), n = P.n, m = n / 2 | 0, h = H * u, hy = .10 + h, yc = hy + .437, gy = 1.38 - c.D * u, x0 = X - .205, xl = n === 1 ? X - RR : x0 - .11 * (m - 1), ge = gy + .078; hg.position.set(xl, hy, 0); hg.mass(P.m); grip.position.y = gy; dv.show(c.E); big.rotation.z = -c.D * u / RR; rp.arc[0].position.set(X, FY, 0);
        const seg = [['l', [X + RR, ge], [X + RR, FY]], ['a', X, FY, RR, 0, PI], ['l', [X - RR, FY], [X - RR, m ? yc : hy + .318]]]; yk.forEach((y, i) => { y.visible = i + 1 === m; }); if (m) yk[m - 1].position.set(xl, yc, 0); an.visible = m > 0; an.position.x = x0 - .22 * (m - 1) - r; at.str = Array.from({ length: n }, (_, i) => X - RR - .11 * i);
        Ls.forEach((p, i) => { const on = i < m, x = x0 - .22 * i; p.visible = rp.arc[3 + i].visible = on; if (!on) return; p.position.set(x, yc, 0); p.rotation.z = (n - 1 - 2 * i) * h / r; rp.arc[3 + i].position.set(x, yc, 0); seg.push(['a', x, yc, r, 0, -PI]); const last = i === m - 1; seg.push(['l', [x - r, yc], [x - r, last ? 1.785 : UY]]); if (!last) seg.push(['a', x - .11, UY, r, 0, PI], ['l', [x - .11 - r, UY], [x - .11 - r, yc]]); }); Us.forEach((U, i) => { const on = i < m - 1; U.h.visible = U.p.visible = rp.arc[1 + i].visible = on; U.p.rotation.z = -(n - 2 - 2 * i) * h / r; rp.arc[1 + i].position.set(X - .315 - .22 * i, UY, 0); });
        c.rope = rp.lay(seg); ar.put([X + RR + .115, gy + .05, 0], [0, -1, 0], Math.min(len(c.E), .28)); at.load = [xl, hy + .17, .08]; at.eff = [X + RR + .03, gy + .06, .05]; return c; } };
  };

  /* Lever and pulleys in one machine. b = effort arm (load arm 0.20 m), n = rope parts. The short end of the lever pulls 0.12 m of rope. */
  R.combo = (s, X) => {
    const g = group(s), dv = dev(), PY = 1.36, a = .20, S0 = .12, UY = .97, r = .055; s.add('combo', 'frame', [X, 0, 0], { par: g, ct: true }); const bar = s.add('combo', 'bar', [X, PY, 0], { par: g }), mk = () => ({ c: s.add('lever', 'clamp', [0, 0, 0], { par: g }), e: s.add('lever', 'eye', [0, 0, 0], { par: g }) }), cs = mk(), ce = mk(), U = s.add('pulley', 'small', [X - .365, UY, 0], { par: g }), bu = s.add('combo', 'bracket', [X - .365, UY, 0], { par: g }), ba = s.add('combo', 'bracket', [0, UY, 0], { par: g }), Ls = [0, 1].map(() => s.add('pulley', 'small', [0, 0, 0], { par: g })), yk = [1, 2].map(i => s.add('crane', 'yoke' + i, [0, 0, 0], { par: g })), hg = hanger(s, g), w = winch(s, g, 'up', dv), cable = LAB.cord(g), ar = LAB.arrow(g), rp = ropes(g, 4, [[r, 1], [r, 0], [r, 0]]), at = { load: [0, 0, 0], eff: [0, 0, 0], lev: [0, 0, 0], pul: [0, 0, 0] };
    return { g, at,
      calc: P => { const W = P.m * LAB.G, k = P.b / a; return { W, k, n: P.n, F: W / P.n, E: W / (P.n * k), h: S0 / P.n, D: S0 * k, ma: k * P.n }; },
      set(P, u) { const c = this.calc(P), n = P.n, m = n / 2, h = c.h * u, th = -Math.asin(S0 / a * (u - .5)), C = cos(th), S = sin(th), pS = [X - a * C, PY - a * S], pE = [X + P.b * C, PY + P.b * S]; bar.rotation.z = th; for (const [q, p] of [[cs, pS], [ce, pE]]) { q.c.position.set(p[0], p[1], 0); q.c.rotation.z = th; q.e.position.set(p[0], p[1], 0); }
        const hy = .10 + h, yc = hy + .437, x0 = X - .255, xl = x0 - .11 * (m - 1); hg.position.set(xl, hy, 0); hg.mass(P.m); yk.forEach((y, i) => { y.visible = i + 1 === m; }); yk[m - 1].position.set(xl, yc, 0); U.visible = bu.visible = rp.arc[0].visible = n === 4; U.rotation.z = -2 * h / r; rp.arc[0].position.set(X - .365, UY, 0); ba.position.x = x0 - .22 * (m - 1) - r; const seg = [['l', [pS[0], pS[1] - .062], [X - .20, yc]]];
        Ls.forEach((p, i) => { const on = i < m, x = x0 - .22 * i; p.visible = rp.arc[1 + i].visible = on; if (!on) return; p.position.set(x, yc, 0); p.rotation.z = (n - 1 - 2 * i) * h / r; rp.arc[1 + i].position.set(x, yc, 0); seg.push(['a', x, yc, r, 0, -PI], ['l', [x - r, yc], [x - r, UY]]); if (i < m - 1) seg.push(['a', x - .11, UY, r, 0, PI], ['l', [x - .11 - r, UY], [x - .11 - r, yc]]); }); rp.lay(seg);
        w.position.set(pE[0], .146, 0); w.turn(c.D * u); cable.set([pE[0], .255, 0], [pE[0], pE[1] - .066, 0]); dv.show(c.E); ar.put([pE[0], pE[1] - .08, .025], [0, -1, 0], Math.min(len(c.E) + .04, .34)); at.load = [xl, hy + .17, .08]; at.eff = [pE[0] + .02, pE[1] - .22, .03]; at.lev = [X + .02, PY + .05, .02]; at.pul = [X - .30, UY + .16, -.03]; return c; } };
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
  /* Mechanical advantage picture: the load bar is filled with copies of the effort bar. */
  LAB.maBars = (g, W0, E0, o = {}) => {
    const C = LAB.C, x = 120, y = 100, w = 520, h = 470, top = Math.max(W0, E0), bar = (X, F0, col, name) => { const H = F0 / top * h; g.fillStyle = col; g.globalAlpha = .9; g.fillRect(X, y + h - H, 150, H); g.globalAlpha = 1; LAB.txt(g, name, X + 75, y + h + 34, 38, col, 760); LAB.txt(g, LAB.N(F0), X + 75, y + h - H - 26, 38, col, 760); return H; };
    LAB.txt(g, 'How many efforts fit in the load?', x + w / 2 - 20, 26, 36, C.T, 740); bar(x + 20, E0, C.H, 'effort'); const H = bar(x + 310, W0, C.K, 'load'), e = E0 / top * h; g.fillStyle = '#08131b'; for (let q = e; q < H - 3; q += e) g.fillRect(x + 310, y + h - q - 3, 150, 6);
    LAB.big(g, 960, 110, 'LOAD ÷ EFFORT', `${LAB.F3(W0)} ÷ ${LAB.F3(E0)}`, C.T); LAB.txt(g, 'MECHANICAL', 960, 330, 36, C.M, 650); LAB.txt(g, 'ADVANTAGE', 960, 374, 36, C.M, 650); LAB.txt(g, o.ma || LAB.M(W0 / E0), 960, 490, 150, C.E, 800);
  };
  LAB.F3 = v => F(v, v < 99.95 && Math.abs(v - Math.round(v)) > .04 ? 1 : 0); LAB.M = v => String(+v.toFixed(2)); /* mechanical advantage has no unit */
  LAB.ioCols = (s, x, z) => { const m = s.columns(x, z, [['Work in', 0xff3b4e, 'amber'], ['Work out', 0x2f86ff, 'cyan']]), set = m.set; m.io = (c, u) => { const a = c.E * c.D, b = c.W * c.h; set([a * u, b * u], Math.max(a, b) * 1.12); }; return m; };
  LAB.fCols = (s, x, z) => { const m = s.columns(x, z, [['Effort', 0xff3b4e, 'amber'], ['Load', 0x2f86ff, 'cyan']]); m.f = c => m.set([c.E, c.W], Math.max(c.E, c.W) * 1.05); return m; };
  LAB.vec = a => v => v.set(a()[0], a()[1], a()[2]);
})();
/* ===== tabs/1-what is mechanical advantage ===== */
(function () {
  const LAB = window.LAB, F = LAB.fmt, N = LAB.N, M = LAB.M, X = -1.12;
  LAB.tabs.push({
    nav: 'What is it?', title: 'How many times is your force multiplied?', startLabel: 'Press the bar', table: true, tableTitle: 'Your trials', hold: 3,
    explain: 'A pry bar lets a small force move a heavy load. The force you use is the effort. Mechanical advantage tells you how many times larger the load is than the effort.',
    params: [{ key: 'a', type: 'range', label: 'Load arm (load to fulcrum)', min: .2, max: .8, step: .1, dec: 1, unit: 'm', def: .4, physical: true }, { key: 'M', type: 'range', label: 'Mass of the load', min: 50, max: 150, step: 50, fmt: v => v + ' kg', def: 100, physical: true }],
    reads: [{ k: 'l', label: 'Load', c: 'cyan' }, { k: 'e', label: 'Effort', c: 'amber' }, { k: 'm', label: 'Mechanical advantage', c: 'net' }, { k: 'b', label: 'Effort arm' }],
    steps: ['Set the load arm to 0.4 m. Press the bar and read load and effort.', 'Divide the load by the effort. Check your answer on the display.', 'Move the fulcrum closer to the load. What happens to the mechanical advantage?', 'Change only the mass. Does the mechanical advantage change?'],
    remember: ['Mechanical advantage (MA) = load ÷ effort.', 'It compares two forces, so it has no unit.', 'It depends on the machine, not on how heavy the load is (without friction).'],
    auto: [{ set: { a: .4, M: 100 }, say: 'Load 980 N, effort 327 N: mechanical advantage 3.' }, { set: { a: .2, M: 100 }, say: 'Fulcrum closer to the load: mechanical advantage 7.' }, { set: { a: .2, M: 150 }, say: 'A heavier load needs more effort, but it is still 7.' }, { set: { a: .8, M: 100 }, say: 'Equal arms: mechanical advantage 1.' }],
    note: 'Real speed. Simplified: light bar, no friction, slow steady motion. The bar is 1.6 m from load to effort.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.crow(s, X), mon = s.display(.98, -.66, -.14), col = LAB.fCols(s, 1.22, .30); let log = [];
      Object.assign(s, {
        cam: LAB.view({ target: [0, .74, 0], w: 3.15, h: 1.72, wNarrow: 3.3 }), clear() { log = []; }, manual() { log = []; s.reset(); }, after: () => { if (s.done && LAB.app.mode === 'manual' && !log.some(q => q[0] === s.P.a && q[1] === s.P.M)) { log.push([s.P.a, s.P.M]); if (log.length > 6) log.shift(); } },
        sync() { const u = s.pose(), c = s.c = r.set(s.P, u); col.f(c); mon.set(s.P.a + '|' + s.P.M, g => LAB.maBars(g, c.W, c.E)); },
        read() {
          const c = s.c, x = `${LAB.F3(c.W)} N ÷ ${LAB.F3(c.E)} N = ${M(c.ma)}`; return { r: { l: N(c.W), e: N(c.E), m: M(c.ma), b: F(c.b, 1) + ' m' }, table: { head: ['Load arm (m)', { t: 'Load (N)', c: 'cyan' }, { t: 'Effort (N)', c: 'amber' }, { t: 'Load ÷ effort', c: 'net' }], rows: log.length ? log.map(([a, m]) => { const q = r.calc({ a, M: m }); return [F(a, 1), F(q.W, 0), F(q.E, 1), M(q.ma)]; }) : [['–', '–', '–', '–']] },
            verdict: [s.done ? 'equation rest' : 'equation', s.t <= LAB.T0 && LAB.app.mode === 'manual' ? 'MA = load ÷ effort' : 'MA = ' + x, s.t <= LAB.T0 ? 'Predict first: will the press need more or less force than the load?' : Math.abs(c.ma - 1) < .01 ? 'The effort equals the load. The bar only changes the direction of the force.' : `The bar makes your force ${M(c.ma)} times larger.`] };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => `Load ${N(s.c.W)}`, at: LAB.vec(() => r.at.load), lift: 12 }, { cls: 'amber', pr: 8, text: () => `Effort ${N(s.c.E)}`, at: LAB.vec(() => r.at.eff), lift: 6 }, { cls: 'gold', pr: 6, text: 'Fulcrum', at: LAB.vec(() => r.at.piv), lift: -22 }, { pr: 3, text: () => `Load arm ${F(s.P.a, 1)} m`, at: v => v.set(X + s.P.a / 2 + .02, .34, .05), lift: -14 }, { pr: 3, text: () => `Effort arm ${F(1.6 - s.P.a, 1)} m`, at: v => v.set(X + s.P.a + (1.6 - s.P.a) * .5, .357 + (s.c.ye - .357) * .5, .03), lift: 14 }, ...col.labels]
      }); return LAB.drive(s, P => r.calc(P), () => 3.4);
    }
  });
})();
/* ===== tabs/2-more, equal or less than one ===== */
(function () {
  const LAB = window.LAB, F = LAB.fmt, N = LAB.N, M = LAB.M, XS = [-1.12, -.27, .43], KN = { 3: '1/3', 2: '1/2' };
  LAB.tabs.push({
    nav: 'More, equal or less', title: 'Greater than 1, equal to 1, less than 1', startLabel: 'Raise all three loads', table: true, tableTitle: 'Same load, three machines', hold: 3,
    explain: 'Three levers raise equal loads by the same height. Lever A multiplies the force. Lever B only turns it around. Lever C needs a larger force, but its load moves farther than the effort.',
    params: [{ key: 'm', type: 'range', label: 'Mass of each load', min: 5, max: 20, step: 5, fmt: v => v + ' kg', def: 10, physical: true }, { key: 'ka', type: 'choice', label: 'Lever A: effort arm ÷ load arm', def: 4, physical: true, options: [2, 3, 4].map(v => ({ v, label: String(v) })) }, { key: 'kc', type: 'choice', label: 'Lever C: effort arm ÷ load arm', def: 3, physical: true, options: [{ v: 2, label: '1/2' }, { v: 3, label: '1/3' }] }],
    reads: [{ k: 'a', label: 'A: effort', c: 'amber' }, { k: 'b', label: 'B: effort', c: 'amber' }, { k: 'c', label: 'C: effort', c: 'amber' }, { k: 'l', label: 'Each load', c: 'cyan' }],
    steps: ['Raise all three loads. Which winch pulls hardest?', 'Watch how far each effort cable moves. Which moves least?', 'Change lever A. How do its effort and distance change?', 'Find the lever with a mechanical advantage of less than 1. What is it good for?'],
    remember: ['MA greater than 1: a small effort moves a large load.', 'MA equal to 1: same force, but the direction can change.', 'MA less than 1: more effort, but the load moves farther and faster.'],
    auto: [{ set: { m: 10, ka: 4, kc: 3 }, say: 'Same load: efforts of 24.5 N, 98 N and 294 N.' }, { set: { m: 10, ka: 2, kc: 2 }, say: 'Effort arms now 2 times and 1/2 of the load arms: 49 N and 196 N.' }, { set: { m: 20, ka: 4, kc: 3 }, say: 'Twice the load: twice every effort, same mechanical advantage.' }],
    note: 'Real speed. Simplified: light beams, no friction, slow steady motion. Each load rises 6 cm.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.trio(s, XS), mon = s.display(1.22, -.42, -.22);
      Object.assign(s, {
        cam: LAB.view({ target: [.04, .72, 0], w: 3.25, h: 1.72, wNarrow: 3.4 }),
        sync() { const u = s.pose(); s.c3 = r.set(s.P, u); s.c = s.c3[0]; const C = LAB.C; mon.set(LAB.fdKey(s.P, u), g => { LAB.txt(g, 'Effort needed for the same load', 590, 46, 44, C.T, 760); const top = Math.max(...s.c3.map(c => c.E)) * 1.08, y = 560, h = 400; s.c3.forEach((c, i) => { const x = 130 + i * 330; g.fillStyle = C.K; g.fillRect(x, y - c.W / top * h, 90, c.W / top * h); g.fillStyle = C.H; g.fillRect(x + 100, y - c.E / top * h, 90, c.E / top * h); LAB.txt(g, F(c.E, c.E < 99.9 ? 1 : 0) + ' N', x + 145, y - c.E / top * h - 24, 34, C.H, 750); LAB.txt(g, 'ABC'[i], x + 95, y + 36, 46, C.T, 800); LAB.txt(g, 'MA ' + (c.ma < 1 ? KN[s.P.kc] : M(c.ma)), x + 95, y + 92, 46, C.E, 800); }); }); },
        read() {
          const [a, b, c] = s.c3, u = s.u; return { r: { a: N(a.E), b: N(b.E), c: N(c.E), l: N(a.W) }, table: { head: ['Lever', { t: 'Effort (N)', c: 'amber' }, 'Effort moved (cm)', 'Load moved (cm)', { t: 'MA', c: 'net' }], rows: s.c3.map((q, i) => ['ABC'[i], F(q.E, 1), F(q.D * u * 100, 1), F(q.h * u * 100, 1), q.ma < 1 ? KN[s.P.kc] : M(q.ma)]) },
            verdict: s.done ? ['equation rest', `A: MA ${M(a.ma)}   B: MA 1   C: MA ${KN[s.P.kc]}`, `Lever A saves force but its cable moved ${M(a.ma)} times as far as the load. Lever C used more force, but its load moved ${s.P.kc} times as far as the cable.`] : ['equation', 'MA = load ÷ effort', s.t <= LAB.T0 ? 'All loads are equal. Predict which effort will be the largest.' : 'Watch the three cables: they move by different distances in the same time.'] };
        },
        labels: r.st.flatMap((o, i) => [{ cls: 'amber', pr: 7, text: () => `Effort ${N(s.c3[i].E)}`, at: LAB.vec(() => o.at.eff), lift: -44 }, { cls: 'gold', pr: 8, text: () => `MA ${s.c3[i].ma < 1 ? KN[s.P.kc] : M(s.c3[i].ma)}`, at: LAB.vec(() => o.at.top), lift: 0 }]).concat([{ cls: 'cyan', pr: 5, text: () => `Load ${N(s.c.W)}`, at: LAB.vec(() => r.st[0].at.load), lift: -56 }])
      }); return LAB.drive(s, P => r.calc(P)[0], () => 3.4);
    }
  });
})();
/* ===== tabs/3-force and distance ===== */
(function () {
  const LAB = window.LAB, F = LAB.fmt, N = LAB.N, M = LAB.M, X = -1.36, HS = [.6, .4, .3, .2];
  LAB.tabs.push({
    nav: 'Force and distance', title: 'What you gain in force, you pay in distance', startLabel: 'Pull the load up', table: true, tableTitle: 'Your results for this load', hold: 3,
    explain: 'The load is always pulled 1.20 m along the ramp. A gentle slope raises it only a little, so the effort is small. You can find the mechanical advantage from the forces or from the distances.',
    params: [{ key: 'h', type: 'choice', label: 'Height gained by the load', def: .6, physical: true, options: HS.map(v => ({ v, label: F(v, 2) + ' m' })) }, { key: 'm', type: 'range', label: 'Mass of the load', min: 10, max: 30, step: 10, fmt: v => v + ' kg', def: 20, physical: true }],
    reads: [{ k: 'f', label: 'Load ÷ effort', c: 'net' }, { k: 'g', label: 'Distance ÷ height', c: 'net' }, { k: 'd', label: 'Distance pulled', c: 'amber' }, { k: 'h', label: 'Height gained', c: 'cyan' }],
    steps: ['Pull 20 kg up the steepest slope. Note the effort.', 'Make the slope gentler. What happens to effort and height?', 'Compare “Load ÷ effort” with “Distance ÷ height”.', 'Compare the work in and the work out. Did you gain any work?'],
    remember: ['Without friction: MA = distance moved by effort ÷ distance moved by load.', 'MA of 4: a quarter of the force, but 4 times the distance.', 'A machine can multiply force. It cannot multiply work.'],
    auto: [{ set: { h: .6, m: 20 }, say: '1.20 m along for 0.60 m up: mechanical advantage 2.' }, { set: { h: .3, m: 20 }, say: '1.20 m along for 0.30 m up: mechanical advantage 4.' }, { set: { h: .2, m: 20 }, say: 'A gentle slope: mechanical advantage 6.' }],
    note: 'Real speed. Simplified: no friction, light trolley, slow steady pull.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.tilt(s, X), mon = s.display(1.06, -.62, -.18), col = LAB.ioCols(s, 1.06, .32); let log = {}, key = 0;
      Object.assign(s, {
        cam: LAB.view({ target: [0, .74, 0], w: 3.15, h: 1.72, wNarrow: 3.3 }), clear() { log = {}; }, manual() { log = {}; s.reset(); }, after: () => { if (s.done) log[s.P.h] = 1; },
        sync() { if (key !== s.P.m && LAB.app.mode === 'manual') log = {}; key = s.P.m; const u = s.pose(), c = s.c = r.set(s.P, u); col.io(c, u); mon.set(LAB.fdKey(s.P, u), g => LAB.fd(g, c, u)); },
        read() {
          const c = s.c, u = s.u; return { r: { f: M(c.ma), g: u > 0 ? M(c.D * u / (c.h * u)) : '–', d: F(c.D * u, 2) + ' m', h: F(c.h * u, 2) + ' m' }, table: { head: ['Height (m)', { t: 'Effort (N)', c: 'amber' }, { t: 'Load ÷ effort', c: 'net' }, { t: 'Distance ÷ height', c: 'net' }, { t: 'Work in (J)', c: 'teal' }], rows: HS.map(h => { const q = r.calc({ h, m: s.P.m }), ok = log[h]; return [F(h, 2), ok ? F(q.E, 1) : '–', ok ? M(q.W / q.E) : '–', ok ? M(q.D / q.h) : '–', ok ? F(q.E * q.D, 1) : '–']; }) },
            verdict: s.done ? ['equation rest', `MA = 1.20 m ÷ ${F(c.h, 2)} m = ${M(c.ma)}`, `Load ÷ effort = ${F(c.W, 0)} ÷ ${F(c.E, 1)} = ${M(c.ma)}. Work in = work out = ${F(c.E * c.D, 1)} J.`] : ['equation', 'MA = distance ÷ height', s.t <= LAB.T0 ? `The load moves 1.20 m along and ${F(c.h, 2)} m up. Predict the effort.` : 'The two work columns rise together.'] };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => `Load ${N(s.c.W)}`, at: LAB.vec(() => r.at.load), lift: 14 }, { cls: 'amber', pr: 8, text: () => `Effort ${N(s.c.E)}`, at: LAB.vec(() => r.at.eff), lift: 24 }, { cls: 'gold', pr: 6, text: () => `Mechanical advantage ${M(s.c.ma)}`, at: v => v.set(X + .62, .05, .29), lift: -14 }, { cls: 'teal', pr: 4, text: () => `Height gained ${F(s.c.h * s.u, 2)} m`, at: v => v.set(X + 1.25, .30, .2), lift: 0 }, ...col.labels]
      }); return LAB.drive(s, P => r.calc(P), () => 4.0);
    }
  });
})();
/* ===== tabs/4-friction ===== */
(function () {
  const LAB = window.LAB, F = LAB.fmt, N = LAB.N, M = LAB.M, X = -.02, NS = [1, 2, 4, 6];
  LAB.tabs.push({
    nav: 'Friction', title: 'Real machines give a little less', startLabel: 'Pull the rope', table: true, tableTitle: 'Your results for this crane', hold: 3,
    explain: 'With perfect pulleys, 4 rope parts give a mechanical advantage of 4. In a real crane, friction at every pulley uses up some of your pull. The real mechanical advantage is smaller than the ideal one.',
    params: [{ key: 'n', type: 'choice', label: 'Rope parts holding the load', def: 4, physical: true, options: NS.map(v => ({ v, label: String(v) })) }, { key: 'f', type: 'choice', label: 'Pulley bearings', def: 1, physical: true, options: [{ v: 1, label: 'No friction' }, { v: .95, label: 'Good' }, { v: .85, label: 'Worn' }] }, { key: 'm', type: 'range', label: 'Mass of the load', min: 5, max: 20, step: 5, fmt: v => v + ' kg', def: 20, physical: true }],
    reads: [{ k: 'e', label: 'Effort', c: 'amber' }, { k: 'm', label: 'Real MA (load ÷ effort)', c: 'net' }, { k: 'i', label: 'Ideal MA (rope parts)' }, { k: 'w', label: 'Efficiency', c: 'teal' }],
    steps: ['Use 4 rope parts with no friction. Read the effort.', 'Change to worn bearings. What happens to the effort?', 'Look at the work columns. Where does the missing work go?', 'Use worn bearings with 6 rope parts. Is the real MA close to 6?'],
    remember: ['Real MA = load ÷ effort. Friction makes it smaller than the ideal MA.', 'Work lost to friction becomes thermal energy.', 'Efficiency = work out ÷ work in × 100 %. It is always below 100 % in real machines.'],
    auto: [{ set: { n: 4, f: 1, m: 20 }, say: 'No friction: 4 rope parts give a mechanical advantage of 4.' }, { set: { n: 4, f: .85, m: 20 }, say: 'Worn bearings: more effort, so only 2.71.' }, { set: { n: 6, f: .85, m: 20 }, say: 'More pulleys mean more friction: 3.53 instead of 6.' }, { set: { n: 6, f: .95, m: 20 }, say: 'Good bearings bring it back up to 5.03.' }],
    note: 'Real speed. Simplified: light pulleys. Each pulley passes on 100 %, 95 % or 85 % of the rope force.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.crane(s, X), mon = s.display(1.10, -.36, -.18), col = LAB.ioCols(s, -1.34, .0); let log = {}, key = '';
      Object.assign(s, {
        cam: LAB.view({ target: [-.06, .96, 0], w: 3.15, h: 2.06, wNarrow: 3.3 }), clear() { log = {}; }, manual() { log = {}; s.reset(); }, after: () => { if (s.done) log[s.P.n] = 1; },
        sync() {
          const k = s.P.m + '|' + s.P.f; if (k !== key && LAB.app.mode === 'manual') log = {}; key = k; const u = s.pose(), c = s.c = r.set(s.P, u), C = LAB.C; col.io(c, u);
          mon.set(LAB.fdKey(s.P, u), g => { LAB.graph(g, 125, 110, 620, 440, { title: 'Mechanical advantage', xl: 'rope parts', x1: 6.5, xs: 1, y1: 6.5, ys: 1, lines: [{ p: [[0, 0], [6.4, 6.4]], c: C.M, w: 5 }, ...(s.P.f < 1 ? [{ p: [[0, 0], ...NS.map(n => [n, r.calc({ ...s.P, n }).ma])], c: C.E, w: 8 }] : [])], dots: [[s.P.n, s.P.n, C.M, 12], [s.P.n, c.ma, C.E, 17]] }); LAB.txt(g, 'ideal', 640, 165, 34, C.M, 700, 'right'); LAB.big(g, 975, 90, 'REAL MA', M(c.ma), C.E); LAB.big(g, 975, 290, 'IDEAL MA', String(c.ideal), C.T); LAB.big(g, 975, 490, 'EFFICIENCY', F(c.eta * 100, 0) + ' %', C.P); });
        },
        read() {
          const c = s.c, u = s.u, wi = c.E * c.D, wo = c.W * c.h; return { r: { e: N(c.E), m: M(c.ma), i: String(c.ideal), w: F(c.eta * 100, 0) + ' %' }, table: { head: ['Rope parts', { t: 'Effort (N)', c: 'amber' }, 'Rope pulled (m)', { t: 'Real MA', c: 'net' }, { t: 'Efficiency', c: 'teal' }], rows: NS.map(n => { const q = r.calc({ ...s.P, n }), ok = log[n]; return [String(n), ok ? F(q.E, 1) : '–', F(q.D, 2), ok ? M(q.ma) : '–', ok ? F(q.eta * 100, 0) + ' %' : '–']; }) },
            verdict: s.done ? ['equation rest', `MA = ${F(c.W, 0)} N ÷ ${F(c.E, 1)} N = ${M(c.ma)}`, s.P.f === 1 ? 'No friction: the real and ideal mechanical advantage are equal.' : `Work in ${F(wi, 1)} J, work out ${F(wo, 1)} J. Friction turned ${F(wi - wo, 1)} J into thermal energy.`] : ['equation', `Ideal MA = ${c.ideal}`, s.t <= LAB.T0 ? (s.P.f === 1 ? 'Perfect pulleys: the effort is the load divided by the rope parts.' : 'Will the real mechanical advantage reach the ideal value?') : 'The rope passes over every pulley. Each one with friction takes a little of the pull.'] };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => `Load ${N(s.c.W)}`, at: LAB.vec(() => r.at.load), lift: -60 }, { cls: 'amber', pr: 8, text: () => `Effort ${N(s.c.E)}`, at: LAB.vec(() => r.at.eff), lift: 14 }, { cls: 'gold', pr: 6, text: () => `MA ${M(s.c.ma)} (ideal ${s.c.ideal})`, at: v => v.set(X - .3, 1.88, 0), lift: 2 }, ...[0, 1, 2, 3, 4, 5].map(i => ({ pr: 9, text: () => s.P.n > i ? String(i + 1) : '', at: v => v.set(r.at.str[i] || 0, 1.16, .01), lift: -8 })), ...col.labels]
      }); return LAB.drive(s, P => r.calc(P), c => 1.5 + c.D / .4);
    }
  });
})();
/* ===== tabs/5-combine machines ===== */
(function () {
  const LAB = window.LAB, F = LAB.fmt, N = LAB.N, M = LAB.M, X = -.34;
  LAB.tabs.push({
    nav: 'Combine machines', title: 'Two machines multiply together', startLabel: 'Pull the lever', table: true, tableTitle: 'Step by step', hold: 3,
    explain: 'Here a lever pulls the rope of a set of pulleys. The lever multiplies your force first. Then the pulleys multiply it again.',
    params: [{ key: 'b', type: 'choice', label: 'Lever: effort arm (load arm is 0.20 m)', def: .6, physical: true, options: [.4, .6, .8].map(v => ({ v, label: F(v, 2) + ' m' })) }, { key: 'n', type: 'choice', label: 'Pulleys: rope parts', def: 2, physical: true, options: [2, 4].map(v => ({ v, label: String(v) })) }, { key: 'm', type: 'range', label: 'Mass of the load', min: 5, max: 20, step: 5, fmt: v => v + ' kg', def: 20, physical: true }],
    reads: [{ k: 'a', label: 'MA of the lever' }, { k: 'b', label: 'MA of the pulleys' }, { k: 'm', label: 'Total MA', c: 'net' }, { k: 'e', label: 'Effort', c: 'amber' }],
    steps: ['Find the mechanical advantage of the lever: effort arm ÷ load arm.', 'Count the rope parts to find the MA of the pulleys.', 'Multiply the two numbers. Then test your prediction.', 'Which settings give the largest total? How far does the load rise?'],
    remember: ['Total MA = MA of machine 1 × MA of machine 2.', 'Do not add them. They multiply.', 'A larger total means the load moves an even shorter distance.'],
    auto: [{ set: { b: .6, n: 2, m: 20 }, say: 'Lever 3, pulleys 2: total 3 × 2 = 6.' }, { set: { b: .6, n: 4, m: 20 }, say: 'Lever 3, pulleys 4: total 3 × 4 = 12.' }, { set: { b: .8, n: 4, m: 20 }, say: 'Lever 4, pulleys 4: total 16. The effort is only 12.3 N.' }],
    note: 'Real speed. Simplified: light parts, no friction, slow steady motion. The short end of the lever pulls 12 cm of rope.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.combo(s, X), mon = s.display(1.27, -.46, -.20), col = LAB.fCols(s, -1.50, .10);
      Object.assign(s, {
        cam: LAB.view({ target: [-.03, .80, 0], w: 3.4, h: 1.84, wNarrow: 3.4 }),
        sync() { const u = s.pose(), c = s.c = r.set(s.P, u), C = LAB.C; col.f(c); mon.set(LAB.fdKey(s.P, 0), g => { LAB.txt(g, 'Follow the force', 590, 50, 48, C.T, 760); [['effort', c.E, C.H], ['rope', c.F, C.E], ['load', c.W, C.K]].forEach(([n, v, q], i) => { const x = 170 + i * 420; g.fillStyle = q; g.globalAlpha = .2; g.fillRect(x - 135, 140, 270, 170); g.globalAlpha = 1; LAB.txt(g, n, x, 180, 40, C.T, 700); LAB.txt(g, N(v), x, 250, 62, q, 800); if (i < 2) { const X1 = x + 210; LAB.txt(g, '× ' + M(i ? c.n : c.k), X1, 200, 54, C.T, 800); LAB.txt(g, '➜', X1, 262, 54, C.M, 700); LAB.txt(g, i ? 'pulleys' : 'lever', X1, 340, 36, C.M, 700); } }); LAB.txt(g, 'TOTAL MECHANICAL ADVANTAGE', 590, 440, 38, C.M, 650); LAB.txt(g, `${M(c.k)} × ${c.n} = ${M(c.ma)}`, 590, 550, 120, C.E, 800); }); },
        read() {
          const c = s.c, u = s.u; return { r: { a: M(c.k), b: String(c.n), m: M(c.ma), e: N(c.E) }, table: { head: ['Where', 'Force (N)', 'Moved (cm)', { t: 'Work (J)', c: 'teal' }], rows: [['Effort on lever', F(c.E, 1), F(c.D * u * 100, 1), F(c.E * c.D * u, 1)], ['Rope', F(c.F, 1), F(12 * u, 1), F(c.F * .12 * u, 1)], ['Load', F(c.W, 1), F(c.h * u * 100, 1), F(c.W * c.h * u, 1)]] },
            verdict: [s.done ? 'equation rest' : 'equation', s.t <= LAB.T0 && LAB.app.mode === 'manual' ? 'Total MA = lever × pulleys' : `Total MA = ${M(c.k)} × ${c.n} = ${M(c.ma)}`, s.t <= LAB.T0 ? `The lever gives ${F(s.P.b, 2)} ÷ 0.20 = ${M(c.k)}. The pulleys give ${c.n}.` : s.done ? `${F(c.W, 0)} N ÷ ${F(c.E, 1)} N = ${M(c.ma)}. The load rose only ${F(c.h * 100, 0)} cm while the effort moved ${F(c.D * 100, 0)} cm.` : 'The force grows at each step, and the distance shrinks.'] };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => `Load ${N(s.c.W)}`, at: LAB.vec(() => r.at.load), lift: -60 }, { cls: 'amber', pr: 8, text: () => `Effort ${N(s.c.E)}`, at: LAB.vec(() => r.at.eff), lift: -10 }, { cls: 'gold', pr: 6, text: () => `Lever × ${M(s.c.k)}`, at: LAB.vec(() => r.at.lev), lift: 10 }, { cls: 'gold', pr: 5, text: () => `Pulleys × ${s.c.n}`, at: LAB.vec(() => r.at.pul), lift: 0 }, ...col.labels]
      }); return LAB.drive(s, P => r.calc(P), () => 3.6);
    }
  });
})();
/* ===== tabs/6-challenge ===== */
(function () {
  const LAB = window.LAB, F = LAB.fmt, N = LAB.N, M = LAB.M, C = LAB.C, got = new Set();
  const MIS = {
    1: { n: 'Lift the generator', rig: 'crow', q: 'The press gives at most 200 N. The load weighs 980 N. Set the load arm so that the press can lift it.', fix: { M: 100 }, ok: (P, c) => c.E <= 200, bad: (P, c) => `This needs ${N(c.E)}, but the press gives only 200 N.`, hint: 'You need MA of at least 980 ÷ 200 = 4.9.', eff: 'With a load arm of 0.2 m, MA = 1.4 ÷ 0.2 = 7, so the effort is 140 N.' },
    2: { n: 'Read the ramp', rig: 'tilt', q: 'The winch pulls with 49 N. The load weighs 196 N. What is the mechanical advantage?', fix: { h: .3, m: 20 }, ans: ['a2', 4], tol: .01, hint: 'MA = load ÷ effort.', eff: '196 N ÷ 49 N = 4.' },
    3: { n: 'The real crane', rig: 'crane', q: 'This crane has 4 rope parts and pulleys with friction. Load 196 N, effort 55.6 N. What is its real mechanical advantage?', fix: { n: 4, f: .95, m: 20 }, ans: ['a3', 3.5], tol: .05, hint: 'Do not count the rope parts. Use the forces: load ÷ effort.', eff: '196 N ÷ 55.6 N = 3.5. Friction keeps it below 4.' },
    4: { n: 'Design for 12', rig: 'combo', q: 'Set the lever and the pulleys to get a total mechanical advantage of 12.', fix: { m: 20 }, ok: (P, c) => Math.abs(c.ma - 12) < .01, bad: (P, c) => `Your machine gives ${M(c.k)} × ${c.n} = ${M(c.ma)}.`, hint: 'Find two numbers that multiply to 12.', eff: 'Lever 0.60 ÷ 0.20 = 3. Pulleys 4. 3 × 4 = 12.' },
    5: { n: 'Move it far', rig: 'trio', q: 'Which lever makes the load move farther than the effort?', fix: { m: 10, ka: 4, kc: 3 }, ans: ['a5', 3], tol: .1, hint: 'Look for a mechanical advantage of less than 1.', eff: 'Lever C: MA 1/3. It needs 3 times the force, but the load moves 3 times as far.' }
  };
  LAB.tabs.push({
    nav: 'Challenge', title: 'Use mechanical advantage', startLabel: 'Test it', pips: 5, hold: 3, explain: 'Each mission uses a machine from this lab. Work out the answer first, then test it.',
    params: [{ key: 'q', type: 'choice', label: 'Mission', def: 1, physical: true, options: [1, 2, 3, 4, 5].map(v => ({ v, label: String(v) })) }, { key: 'a', type: 'range', label: 'Load arm', min: .2, max: .8, step: .1, dec: 1, unit: 'm', def: .5, physical: true, show: s => s.P.q === 1 }, { key: 'a2', type: 'range', label: 'Your answer: MA', min: 1, max: 8, step: 1, fmt: v => String(v), def: 1, show: s => s.P.q === 2 }, { key: 'a3', type: 'range', label: 'Your answer: real MA', min: 1, max: 5, step: .1, fmt: v => F(v, 1), def: 1, show: s => s.P.q === 3 }, { key: 'b', type: 'choice', label: 'Lever: effort arm (load arm is 0.20 m)', def: .4, physical: true, show: s => s.P.q === 4, options: [.4, .6, .8].map(v => ({ v, label: F(v, 2) + ' m' })) }, { key: 'n', type: 'choice', label: 'Pulleys: rope parts', def: 2, physical: true, show: s => s.P.q === 4, options: [2, 4].map(v => ({ v, label: String(v) })) }, { key: 'a5', type: 'choice', label: 'Your answer', def: 0, show: s => s.P.q === 5, options: [{ v: 1, label: 'Lever A' }, { v: 2, label: 'Lever B' }, { v: 3, label: 'Lever C' }] }, { key: 'chk', type: 'pad', label: 'Check', show: s => !!s.M().ans, options: [{ v: 'check', label: 'Check my answer' }] }, { key: 'go', type: 'pad', label: 'Continue', options: [{ v: 'next', label: 'Next mission' }] }],
    reads: [{ k: 'l', label: 'Load', c: 'cyan' }, { k: 'e', label: 'Effort', c: 'amber' }, { k: 'd', label: 'Effort moves', c: 'amber' }, { k: 'h', label: 'Load rises', c: 'cyan' }],
    steps: ['Read the mission in the box below.', 'Work out the answer on paper.', 'In missions 1 and 4, set the machine and press “Test it”.', 'In missions 2, 3 and 5, set your answer and check it.'],
    remember: ['MA = load ÷ effort. It has no unit.', 'Without friction, MA = effort distance ÷ load distance.', 'Total MA of two machines: multiply.'],
    auto: [{ set: { q: 1, a: .5 }, say: 'Load arm 0.5 m: 445 N is too much for the press.' }, { set: { q: 1, a: .2 }, say: 'Load arm 0.2 m: 140 N. It works.' }, { set: { q: 2 }, say: 'What is the mechanical advantage of this ramp?' }, { set: { q: 3 }, say: 'What is the real mechanical advantage?' }, { set: { q: 4, b: .6, n: 4 }, say: '3 × 4 = 12.' }, { set: { q: 5 }, say: 'Which lever moves its load the farthest for its effort?' }],
    note: 'Real speed. Simplified: slow steady motion and light parts. Only the crane in mission 3 has friction.',
    build() {
      const s = LAB.stage(), X0 = { crow: -1.12, tilt: -1.36, crane: -.02, combo: -.34, trio: [-1.12, -.27, .43] }, made = {}, mon = s.display(1.20, -.60, -.20), get = n => made[n] || (made[n] = LAB.rigs[n](s, X0[n])), one = c => Array.isArray(c) ? c[2] : c;
      s.M = () => MIS[s.P.q]; const par = P => ({ ...P, ...MIS[P.q].fix }), abc = () => s.P.q === 5, last = () => s.res === true || LAB.app.mode === 'auto' && s.done;
      Object.assign(s, {
        passed: () => got, cam: LAB.view({ target: [.02, .84, 0], w: 3.3, h: 1.98, wNarrow: 3.45 }), fresh() { Object.assign(s.P, { a: .5, a2: 1, a3: 1, b: .4, n: 2, a5: 0 }); s.reset(); }, manual() { s.fresh(); }, onParam(k) { if (k === 'q') s.fresh(); if (/^a\d/.test(k)) s.res = null; },
        action(k, a) { if (a === 'next') { s.P.q = s.P.q % 5 + 1; s.fresh(); return 'stop'; } const m = s.M(); s.res = Math.abs(s.P[m.ans[0]] - m.ans[1]) < m.tol; if (s.res) got.add(s.P.q); },
        after: () => { const m = s.M(); if (s.done && m.ok && s.res === null) { s.res = m.ok(s.P, s.c); if (s.res && LAB.app.mode === 'manual') got.add(s.P.q); } },
        sync() {
          const u = s.pose(), n = s.M().rig, r = get(n); Object.entries(made).forEach(([k, o]) => { (o.st || [o]).forEach(q => { q.g.visible = k === n; }); }); const all = r.set(par(s.P), u), c = s.c = one(all); s.rig = r; s.all = all;
          mon.set([s.P.q, s.res, LAB.fdKey(s.P, u)].join(), (g, W) => { const m = s.M(); LAB.txt(g, `Mission ${s.P.q}: ${m.n}`, W / 2, 64, 54, C.T, 780); LAB.big(g, W * .27, 190, 'LOAD', N(c.W), C.K); LAB.big(g, W * .73, 190, 'EFFORT', abc() ? '? N' : N(c.E), C.H); LAB.big(g, W * .27, 400, 'LOAD RISES', F(c.h * u, 2) + ' m', C.K); LAB.big(g, W * .73, 400, 'MECH. ADVANTAGE', s.res === true || (m.ok && s.done) ? (abc() ? '1/3' : M(c.ma)) : '?', C.E); if (s.res !== null) LAB.txt(g, s.res ? 'CORRECT' : 'TRY AGAIN', W / 2, 620, 64, s.res ? '#7fe0a0' : C.E, 800); });
        },
        read() {
          const m = s.M(), c = s.c, u = s.u; let w = ['equation', `Mission ${s.P.q}: ${m.n}`, m.q]; if (s.res === true) w = ['equation rest', `Mission ${s.P.q} complete`, m.eff]; else if (s.res === false) w = ['equation', 'Not yet', (m.bad ? m.bad(s.P, c) + ' ' : '') + m.hint];
          return { r: { l: N(c.W), e: abc() ? 'see screens' : N(c.E), d: abc() ? '–' : F(c.D * u, 2) + ' m', h: F(c.h * u, 2) + ' m' }, verdict: w };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => abc() ? '' : `Load ${N(s.c.W)}`, at: v => { const p = s.rig.at ? s.rig.at.load : [0, 0, 0]; v.set(p[0], p[1], p[2]); }, lift: 14 }, { cls: 'amber', pr: 8, text: () => abc() ? '' : `Effort ${N(s.c.E)}`, at: v => { const p = s.rig.at ? s.rig.at.eff : [0, 0, 0]; v.set(p[0], p[1], p[2]); }, lift: 12 }, ...[0, 1, 2].map(i => ({ pr: 6, text: () => abc() ? 'Lever ' + 'ABC'[i] : '', at: v => v.set(X0.trio[i], 1.02, 0), lift: 0 }))]
      }); LAB.drive(s, P => { s.res = null; return one(get(MIS[P.q].rig).calc(par(P))); }, () => ({ 1: 3.4, 2: 3.6, 3: 3.6, 4: 3.6, 5: 3.4 })[s.P.q]); return s;
    }
  });
})();
/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['idea', 'compare', 'distance', 'friction', 'combine', 'challenge'];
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
    const m = $('msg'); m.hidden = false; m.textContent = 'Setting up the station…';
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
