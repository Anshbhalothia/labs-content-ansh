/* Energy lab. Needs three.js r128 (three.min.js). Includes three.js r128 example add-ons (MIT). */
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
    LAB.prints = {
      l_gen: plate(1024, 58, '#1b2026', 'GENERATOR', 44, '#cfe9f2'), l_tower: plate(1200, 72, '#1b2026', 'FALLING-WEIGHT GENERATOR   0 – 5 kg', 44, '#9fc4d0'), l_dock: plate(800, 56, '#1b2026', 'ENERGY CONVERTER', 40, '#9fc4d0'), l_tube: plate(1200, 40, '#1b2026', 'LEVITATION TUBE   0 – 4 m/s', 32, '#9fc4d0'), l_rail: plate(1200, 40, '#1b2026', 'MAGNETIC RAIL   pod 1 kg', 32, '#9fc4d0'), l_drop: plate(720, 76, '#1b2026', 'DROP TOWER', 52, '#cfe9f2'),
      l_1kg: plate(256, 116, '#1b2026', '1 kg', 84, '#ffffff'), l_1kgw: plate(256, 118, '#0d0e10', '1 kg', 84, '#ffd27a'),
      hscale: scale(0, .8), dscale: scale(-.02, 1.02), rscale: scale(0, .8), lscale: scale(0, 1.04),
      crule: print(2048, 106, (g, w, h) => { g.fillStyle = '#e9edf0'; g.fillRect(0, 0, w, h); for (let i = 0; i <= 54; i++) { const x = i / 54 * w, t = i % 10 === 0; g.fillStyle = t ? '#b01030' : '#26323c'; g.fillRect(x - (t ? 3 : 1.5), 0, t ? 6 : 3, h * (t ? .42 : i % 5 ? .22 : .32)); if (t) txt(g, i + (i ? '' : ' cm'), clamp(x, 46, w - 30), h * .72, 46, '#10202e', 800); } })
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
/* ===== models/energy hall ===== */
/* The hall, the round stage and the shared instruments. Lengths are in metres; the stage top is y = 0. */
(function () {
  const LAB = window.LAB, K = LAB.kit, E = LAB.engine, T = THREE, AS = window.LAB_ASSETS;
  LAB.G = 9.8;
  /* The hall is a path-traced picture projected from the middle of the room onto its floor, wall and ceiling. */
  const hall = () => K.once('hall', () => {
    const s = new T.Scene(), m = new T.ShaderMaterial({ side: T.BackSide, uniforms: { t: { value: K.tex('pano', false, 0, true) }, m: { value: AS.hall.pmax } }, vertexShader: 'varying vec3 p;void main(){p=position-vec3(0.,.95,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform sampler2D t;uniform float m;void main(){vec3 d=normalize(p);vec2 q=vec2(atan(d.x,-d.z)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5);vec3 c=texture2D(t,q).rgb;c*=c;gl_FragColor=vec4(min(c*c*m,vec3(9.)),1.);}' });
    const w = new T.Mesh(new T.CylinderGeometry(6.9, 6.9, 5.26, 96, 1).translate(0, 2.27, 0), m); w.frustumCulled = false; s.add(w); return s;
  });
  LAB.stage = (key = 1.5) => {
    const { scene, root } = E.stage('env', 3.6, key, [0, .5, 0]), s = { scene, root, bg: hall(), mirror: 0, hide: [], t: 0, done: false }, d = K.part('dais', 'dais'); d.children.forEach(m => { m.castShadow = false; if (m.name === 'stage') E.polish(m.material); }); scene.add(d); s.hide.push(d);
    s.add = (set, part, p = [0, 0, 0], o = {}) => { const g = K.part(set, part, o.swap); g.position.set(...p); if (o.ry) g.rotation.y = o.ry; if (o.k) g.scale.setScalar(o.k); (o.par || root).add(g); if (o.ct) { const c = K.contact(set), h = new T.Group(); h.add(c); h.position.set(p[0], 0, p[2]); h.rotation.y = o.ry || 0; h.scale.setScalar(o.k || 1); root.add(h); s.hide.push(h); } return g; };
    s.plinth = (x, z, ry) => s.add('plinth', 'plinth', [x, 0, z], { ry, ct: true });
    /* Display on its cabinet */
    s.display = (x, z, ry = 0, k = 1.25, up = true) => { if (up) s.plinth(x, z, ry); const m = K.screen(1180, 692); s.add('display', 'display', [x, up ? .42 : 0, z], { ry, k, swap: { screen: m }, ct: !up }); return m; };
    /* Energy meter: one glass tube for each form of energy, all with the same scale */
    s.meter = (x, z, max, list, o = {}) => { const g = new T.Group(), k = o.k || 1.15, y = o.up ? .42 : 0; if (o.up) s.plinth(x, z, 0); const fs = list.map(([name, c], i) => { const q = x + (i - (list.length - 1) / 2) * .165; s.add('meter', 'tube', [q, y, z], { k, ct: !o.up }); const m = new T.MeshStandardMaterial({ color: 0, emissive: c, emissiveIntensity: .85, roughness: .4 }), f = K.mesh(new T.CylinderGeometry(.0165, .0165, 1, 28).translate(0, .5, 0), m, [q, y + .0595 * k, z], false), cap = K.mesh(new T.CylinderGeometry(.0185, .0185, .006, 28), K.material('steel', 'meter'), [q, y, z], false); f.scale.set(k, 1, k); cap.scale.set(k, 1, k); root.add(f, cap); return { f, cap, q, name, y: y + .0595 * k }; });
      return { max, set(v) { v.forEach((e, i) => { const h = K.clamp(e / max, 0, 1) * .5 * k; fs[i].f.scale.y = Math.max(h, 1e-4); fs[i].f.visible = h > 1e-3; fs[i].cap.position.y = fs[i].y + h + .003; }); }, labels: list.map((l, i) => ({ cls: l[2], pr: 1, text: () => typeof l[0] === 'function' ? l[0]() : l[0], at: v => v.set(fs[i].q, y + .585 * k, z), lift: 6 + (o.lift || 0) })) }; };
    return s;
  };
  /* Straight cable between two points */
  LAB.cord = (root, r = .0016, c = 0x9aa4ac) => { const m = K.mesh(new T.CylinderGeometry(r, r, 1, 10).rotateZ(Math.PI / 2).translate(.5, 0, 0), new T.MeshStandardMaterial({ color: c, roughness: .35, metalness: .9 })); root.add(m); const D = new T.Vector3(), X = new T.Vector3(1, 0, 0); m.set = (a, b) => { D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); m.scale.set(D.length() || 1e-5, 1, 1); m.position.set(...a); m.quaternion.setFromUnitVectors(X, D.normalize()); }; return m; };
  /* Thin line of light that marks a height */
  LAB.beam = (root, w, c, r = .0016) => { const m = K.mesh(new T.CylinderGeometry(r, r, w, 8).rotateZ(Math.PI / 2), new T.MeshStandardMaterial({ color: 0, emissive: c, emissiveIntensity: 1.8 }), null, false); m.receiveShadow = false; root.add(m); return m; };
  LAB.KC = 0x1668f0; LAB.PC = 0x00b894; LAB.HC = 0xf01828; LAB.EC = 0xff9500;
  LAB.view = o => Object.assign({ target: [0, .70, 0], dir: [-.10, .13, 1], w: 2.95, h: 1.66, wNarrow: 2.8, fovNarrow: 44, far: 6, min: .25, max: 1.3, floor: .1, box: [-4.6, 4.6, .06, 3, -4.6, 5.4] }, o);
})();
/* ===== tabs/1-what is energy ===== */
/* A falling weight turns a generator. Its potential energy leaves as light, moving air or heat. */
(function () {
  const LAB = window.LAB, K = LAB.kit, T = THREE, F = LAB.fmt, C = LAB.C, TX = -.66, DX = .22, T0 = .6, GEN = .8;
  const DEV = { lamp: { n: 'LED lamp', out: 'Light', eff: .4, c: C.E, hex: LAB.EC, say: 'light' }, fan: { n: 'Fan', out: 'Moving air', eff: .5, c: C.K, hex: LAB.KC, say: 'kinetic energy of moving air' }, heater: { n: 'Heater', out: '', eff: 0, c: C.H, hex: LAB.HC, say: 'thermal energy' } };
  LAB.tabs.push({
    nav: 'What is energy?', title: 'Energy can do work and change form', startLabel: 'Release the weight', table: true, tableTitle: 'Energy account', hold: 3.4,
    explain: 'Energy is the ability to do work. A raised weight has energy because it can fall and turn a machine. Here it turns a generator, which runs a lamp, a fan or a heater.',
    params: [{ key: 'dev', type: 'choice', label: 'Connect to the generator', def: 'lamp', physical: true, options: Object.entries(DEV).map(([v, o]) => ({ v, label: o.n })) }, { key: 'm', type: 'range', label: 'Mass of the weight m', min: 1, max: 5, step: 1, fmt: v => v + ' kg', def: 5, physical: true }, { key: 'h', type: 'range', label: 'Height h', min: .2, max: .8, step: .1, dec: 1, unit: 'm', def: .8, physical: true }],
    reads: [{ k: 'p', label: 'Potential energy left', c: 'teal' }, { k: 'e', label: 'Electrical energy delivered so far', c: 'net' }, { k: 'u', label: 'Useful output' }, { k: 'q', label: 'Thermal energy', c: 'amber' }],
    steps: ['Connect the lamp and release the weight. Watch the energy leave the weight.', 'Connect the fan, then the heater. Which new forms of energy appear?', 'Halve the height. What happens to the total energy?', 'Read the energy account: the total never changes.'],
    remember: ['Energy is the ability to do work. Its SI unit is the joule (J).', 'Energy has many forms: potential, kinetic, electrical, light and thermal energy are some of them.', 'Energy can change from one form to another. It is never created or destroyed.'],
    auto: [{ set: { dev: 'lamp', m: 5, h: .8 }, say: 'The falling weight lights the lamp.' }, { set: { dev: 'fan', m: 5, h: .8 }, say: 'Now the same energy moves the air.' }, { set: { dev: 'heater', m: 5, h: .8 }, say: 'The heater changes all of it to thermal energy.' }, { set: { dev: 'lamp', m: 2, h: .4 }, say: 'Less mass and less height: less energy.' }],
    note: 'Simplified: slow fall, so kinetic energy is left out. Generator 80 % efficient, LED 40 %, fan 50 %.',
    build() {
      const s = LAB.stage(); s.add('chain', 'tower', [TX, 0, 0], { ct: true }); const rot = s.add('chain', 'rotor', [TX, 1.16, -.055]), w = new T.Group(); s.root.add(w); w.add(K.part('chain', 'hanger')); const discs = []; for (let i = 1; i < 5; i++) { const d = K.part('chain', 'disc'); d.position.y = .0200 * i; d.rotation.y = [0, .5, -.35, .25, -.15][i]; w.add(d); discs.push(d); }
      const cord = LAB.cord(s.root, .0018), dock = s.add('chain', 'dock', [DX, 0, 0]);
      const fil = new T.MeshStandardMaterial({ color: 0x6b5416, emissive: 0xffb45a, emissiveIntensity: 0, roughness: .5 }), hot = new T.MeshStandardMaterial({ color: 0x6d655e, emissive: 0xff4a12, emissiveIntensity: 0, roughness: .4, metalness: .6 });
      const D = { lamp: s.add('chain', 'lamp', [DX, 0, 0], { swap: { filament: fil } }), fan: s.add('chain', 'fan', [DX, 0, 0]), heater: s.add('chain', 'heater', [DX, 0, 0], { swap: { hotwire: hot } }) }, blades = s.add('chain', 'blades', [0, .236, 0], { par: D.fan });
      const glow = new T.PointLight(0xffb45a, 0, 2.2, 2); glow.position.set(DX, .24, .02); s.root.add(glow);
      const rib = []; for (let i = 0; i < 6; i++) { const g = new T.PlaneGeometry(.010, 1, 1, 12), m = K.mesh(g, K.once('ribbon', () => new T.MeshStandardMaterial({ color: 0xff8a3a, roughness: .7, side: T.DoubleSide })), null, false); m.frustumCulled = false; D.fan.add(m); rib.push(m); }
      const wind = (k, t) => rib.forEach((m, i) => { const a = Math.PI * (.12 + .152 * i), x0 = .105 * Math.cos(a), y0 = .236 + .105 * Math.sin(a), p = m.geometry.attributes.position, L = .15; for (let j = 0; j <= 12; j++) { const u = j / 12, fl = k * u * .016 * Math.sin(t * 21 - u * 7 + i * 1.9); for (let q = 0; q < 2; q++) p.setXYZ(j * 2 + q, x0 + (q - .5) * .010 + fl * .5, y0 - L * u * (1 - .93 * k) + fl, .040 + L * u * k * .95 + .004); } p.needsUpdate = true; m.geometry.computeVertexNormals(); });
      const mon = s.display(1.02, -.32, -.18), mt = s.meter(-1.30, .08, 40, [['Potential', LAB.PC, 'teal'], [() => DEV[s.P.dev].out, LAB.EC, 'gold'], ['Thermal', LAB.HC, 'amber']]); let spin = 0;
      Object.assign(s, {
        cam: LAB.view({ target: [-.06, .68, 0], h: 1.62, wNarrow: 2.75 }), reset() { s.g = LAB.glide(s.P.h, .24); s.tmax = T0 + s.g.T + .5; s.restart(); spin = 0; },
        sync() {
          const P = s.P, d = DEV[P.dev], z = s.done ? { s: P.h, v: 0 } : s.g.at(s.t - T0), h = s.h = P.h - z.s, m = P.m, E0 = s.E0 = m * LAB.G * P.h; s.pe = m * LAB.G * h; const out = E0 - s.pe; s.el = out * GEN; s.u = s.el * d.eff; s.q = out - s.u; s.v = z.v;
          rot.rotation.z = z.s / .04; w.position.set(TX - .04, .05 + h, .045); discs.forEach((x, i) => { x.visible = i < m - 1; }); cord.set([TX - .04, .05 + h + .155, .045], [TX - .04, 1.16, .045]);
          for (const k in D) D[k].visible = k === P.dev; const pw = z.v / .24 * m / 5; fil.emissiveIntensity = P.dev === 'lamp' ? 9 * Math.pow(pw, .7) : 0; hot.emissiveIntensity = P.dev === 'heater' ? 3.4 * pw : 0; glow.color.setHex(P.dev === 'heater' ? 0xff5a22 : 0xffc27a); glow.intensity = P.dev === 'fan' ? 0 : pw * (P.dev === 'lamp' ? 1.5 : .5);
          blades.rotation.z = -spin; if (P.dev === 'fan') wind(Math.min(1, Math.sqrt(pw) * 1.05), s.t); mt.set([s.pe, s.u, s.q]);
          mon.set([P.dev, s.pe.toFixed(2), E0].join(), (g, W, H) => { const b = [['Potential', s.pe, C.P], ['Thermal', s.q, C.H]]; if (d.out) b.splice(1, 0, [d.out, s.u, d.c]); LAB.bars(g, 110, 110, 640, 490, 40, b); LAB.big(g, 965, 120, 'TOTAL ENERGY', LAB.J(E0, 1), C.T); LAB.big(g, 965, 320, 'STILL IN THE WEIGHT', LAB.J(s.pe, 1), C.P); LAB.big(g, 965, 520, 'CHANGED FORM', LAB.J(out, 1), C.E); });
          mt.set([s.pe, s.u, s.q]);
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.t - T0) + ' s',
        read() {
          const P = s.P, d = DEV[P.dev], pe = +s.pe.toFixed(1), u = +s.u.toFixed(1), tot = +s.E0.toFixed(1), q = tot - pe - u, rows = [['Potential energy left', F(pe)], ...(d.out ? [[d.out, F(u)]] : []), ['Thermal energy', F(Math.max(0, q))], ['Total', F(tot)]];
          return { r: { p: LAB.J(pe, 1), e: LAB.J(s.el, 1), u: d.out ? `${d.out} ${LAB.J(u, 1)}` : 'All thermal', q: LAB.J(Math.max(0, q), 1) }, table: { head: ['Form of energy', { t: 'Energy (J)', c: 'net' }], rows }, verdict: s.t <= T0 ? ['equation', `The raised weight has ${LAB.J(tot, 1)}`, `It can do work when it falls. Predict: which forms of energy will the ${d.n.toLowerCase()} give?`] : [s.done ? 'equation rest' : 'equation', `${F(tot)} J = ${F(pe)} J${d.out ? ` + ${F(u)} J` : ''} + ${F(Math.max(0, q))} J`, s.done ? (d.out ? `The energy of the weight has become ${d.say} and thermal energy. None of it is lost.` : 'All the energy of the weight has become thermal energy. None of it is lost.') : 'Potential energy becomes electrical energy in the generator, then changes form again.'] };
        },
        labels: [{ cls: 'teal', pr: 7, text: () => `${s.P.m} kg weight: ${LAB.J(s.pe, 1)}`, at: v => v.set(TX - .04, .05 + s.h + .10, .09), lift: 8 }, { pr: 5, text: 'Generator', at: v => v.set(TX, 1.31, -.05), lift: 6 }, { cls: 'gold', pr: 6, text: () => DEV[s.P.dev].n, at: v => v.set(DX, s.P.dev === 'fan' ? .37 : .30, .0), lift: 10 }, { pr: 3, text: () => s.t > T0 ? '' : 'Height scale (m)', at: v => v.set(TX + .15, .60, -.04), lift: 0 }, ...mt.labels]
      }); LAB.timed(s); const st = s.step; s.step = dt => { spin += dt * (s.v || 0) / .24 * s.P.m / 5 * 34; st(dt); }; return s;
    }
  });
})();

/* ===== tabs/2-kinetic energy ===== */
/* A levitating pod is launched at a chosen speed and crushes a metal honeycomb with a steady force. */
(function () {
  const LAB = window.LAB, K = LAB.kit, F = LAB.fmt, C = LAB.C, T0 = .12, X0 = -1.05, XA = -.75, XH = .60, LH = .54, FC = 60, Y = .34; let log = [];
  LAB.tabs.push({
    nav: 'Kinetic energy', title: 'Energy of a moving object', startLabel: 'Launch the pod', table: true, tableTitle: 'Your trials', hold: 3.2,
    explain: 'A moving object has kinetic energy. The pod floats on magnets and hits a metal honeycomb. The more kinetic energy it has, the more work it does and the deeper it crushes the block.',
    params: [{ key: 'm', type: 'range', label: 'Mass of the pod m', min: 1, max: 3, step: 1, fmt: v => v + ' kg', def: 1, physical: true }, { key: 'v', type: 'range', label: 'Launch speed v', min: 1, max: 4, step: .5, dec: 1, unit: 'm/s', def: 2, physical: true }],
    reads: [{ k: 'v', label: 'Speed now', c: 'cyan' }, { k: 'e', label: 'Kinetic energy now', c: 'cyan' }, { k: 'd', label: 'Block crushed by d' }, { k: 'w', label: 'Work done on the block', c: 'amber' }],
    steps: ['Launch 1 kg at 2 m/s. Note how far the block is crushed.', 'Predict the result for 4 m/s: twice as deep, or more? Then test it.', 'Go back to 2 m/s and use 2 kg.', 'Compare: which matters more, doubling the mass or doubling the speed?'],
    remember: ['Kinetic energy is the energy of motion: KE = ½ × m × v².', 'Double the mass: twice the kinetic energy.', 'Double the speed: four times the kinetic energy.'],
    auto: [{ set: { m: 1, v: 2 }, say: '1 kg at 2 m/s: ½ × 1 × 2² = 2 J.' }, { set: { m: 1, v: 4 }, say: 'Twice the speed: four times the energy, 8 J.' }, { set: { m: 2, v: 2 }, say: 'Twice the mass: only twice the energy, 4 J.' }, { set: { m: 3, v: 4 }, say: '3 kg at 4 m/s: 24 J.' }],
    note: 'Slow motion: ¼ of real speed. Simplified: no friction or air resistance, steady 60 N from the block.',
    build() {
      const s = LAB.stage(); s.add('tube', 'frame', [0, 0, 0], { ct: true }); const pod = s.add('tube', 'pod', [X0, Y, 0]), rings = [0, 1].map(() => s.add('tube', 'ring', [0, 0, 0], { par: pod })), hon = s.add('tube', 'honey', [XH, Y, 0]), cr = s.add('tube', 'crushed', [XH, Y, 0]);
      const mon = s.display(.42, -.62, -.06, 1.35), mt = s.meter(-.62, -.55, 25, [['Kinetic', LAB.KC, 'cyan'], ['Work done', LAB.HC, 'amber']], { up: true, k: 1.05 });
      Object.assign(s, {
        rate: () => .25, cam: LAB.view({ target: [0, .67, 0], h: 1.56, w: 3.0, wNarrow: 2.85, dir: [-.22, .16, 1] }), clear() { log = []; }, manual() { log = []; s.reset(); },
        reset() { const v = s.P.v; s.ta = 2 * (XA - X0) / v; s.tc = s.ta + (XH - .08 - XA) / v; s.ts = v * s.P.m / FC; s.dm = .5 * s.P.m * v * v / FC; s.tmax = T0 + s.tc + s.ts + .06; s.restart(); },
        sync() {
          const { m, v } = s.P, t = s.t - T0; let x, u, d = 0; if (t <= 0) { x = X0; u = 0; } else if (t < s.ta) { const a = v / s.ta; u = a * t; x = X0 + a * t * t / 2; } else if (t < s.tc) { u = v; x = XA + v * (t - s.ta); } else { const q = Math.min(t - s.tc, s.ts), a = FC / m; u = Math.max(0, v - a * q); d = v * q - a * q * q / 2; if (q >= s.ts) { u = 0; d = s.dm; } x = XH - .08 + d; }
          s.u = u; s.d = d; s.x = x; s.ke = .5 * m * u * u; s.w = FC * d; s.E0 = .5 * m * v * v; s.hit = t >= s.tc; s.lau = t > 0 && t < s.ta;
          pod.position.x = x; rings.forEach((r, i) => { r.visible = i < m - 1; r.position.x = m === 2 ? -.004 : i ? .0110 : -.0188; });
          const c = d / 3, un = LH - d / .75; cr.visible = d > .0008; cr.position.x = XH + d; cr.scale.x = Math.max(c, 1e-4); hon.position.x = XH + d + c; hon.scale.x = un;
          mt.set([s.ke, s.w]); const all = log.concat(s.done ? [[m, v]] : []);
          mon.set([m, v, u.toFixed(2), d.toFixed(3), log.length].join(), (g, W, H) => { const p = []; for (let i = 0; i <= 40; i++) p.push([i / 10, .5 * m * i * i / 100]); LAB.graph(g, 110, 100, 620, 470, { title: `Kinetic energy (J) of ${m} kg`, xl: 'speed (m/s)', x1: 4, xs: 1, y1: 25, ys: 5, lines: [{ p, c: C.K }], dots: [...all.map(q => [q[1], .5 * q[0] * q[1] * q[1], '#ffc24a', 10]), [u, s.ke]] }); LAB.big(g, 960, 110, 'SPEED', F(u, 1) + ' m/s', C.K); LAB.big(g, 960, 310, 'KINETIC ENERGY', LAB.J(s.ke, 1), C.K); LAB.big(g, 960, 510, 'BLOCK CRUSHED BY', F(d * 100, 1) + ' cm', C.H); });
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.t - T0, 2) + ' s',
        read() {
          const { m, v } = s.P, e = F(s.E0, 2), eq = `½ × ${m} kg × (${F(v, 1)} m/s)² = ${e} J`;
          return { r: { v: F(s.u, 1) + ' m/s', e: LAB.J(s.ke), d: F(s.d * 100, 1) + ' cm', w: LAB.J(s.w) }, table: { head: ['m (kg)', 'v (m/s)', { t: 'KE (J)', c: 'cyan' }, 'd (cm)'], rows: log.length ? log.map(r => [F(r[0], 0), F(r[1], 1), F(.5 * r[0] * r[1] * r[1], 2), F(.5 * r[0] * r[1] * r[1] / FC * 100, 1)]) : [['–', '–', '–', '–']] }, verdict: s.done ? ['equation rest', eq, `The pod did ${e} J of work: 60 N × ${F(s.d, 3)} m. The block absorbed the energy, mostly as thermal energy.`] : s.hit ? ['equation', eq, 'The pod slows down as it does work on the block.'] : s.lau ? ['equation', eq, 'The magnetic launcher does work on the pod and gives it kinetic energy.'] : [s.t > T0 ? 'equation' : 'equation', 'KE = ½ × m × v²', s.t > T0 ? 'No force acts along the motion, so the speed and the kinetic energy stay the same.' : 'The pod is at rest, so its kinetic energy is zero.'] };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => s.u > .01 ? `${LAB.J(s.ke, 1)} at ${F(s.u, 1)} m/s` : `Pod ${s.P.m} kg`, at: v => v.set(s.x, Y + .10, 0), lift: 22 }, { cls: 'amber', pr: 6, text: () => s.d > .001 ? `Crushed ${F(s.d * 100, 1)} cm` : 'Metal honeycomb', at: v => v.set(XH + .27, Y - .09, .08), lift: -34 }, { pr: 4, text: 'Magnetic launcher', at: v => v.set(-1.02, Y - .10, .1), lift: -34 }, { pr: 3, text: () => s.t > T0 ? '' : 'Light gates measure speed', at: v => v.set(.18, Y - .10, .1), lift: -34 }, ...mt.labels]
      }); LAB.timed(s, () => { const P = s.P; if (s.done && LAB.app.mode === 'manual' && !log.some(r => r[0] === P.m && r[1] === P.v)) { log.push([P.m, P.v]); if (log.length > 6) log.shift(); } }); return s;
    }
  });
})();

/* ===== tabs/3-potential energy ===== */
/* Two drop towers side by side: each weight drives a pin into a stiff gel block. */
(function () {
  const LAB = window.LAB, K = LAB.kit, T = THREE, F = LAB.fmt, C = LAB.C, T0 = .15, PT = .24, R = 600, XS = [-.80, -.12], N = ['A', 'B'], G = 9.8, HC = ['#ffc24a', '#5fe3cb'];
  LAB.tabs.push({
    nav: 'Potential energy', title: 'Energy stored by height', startLabel: 'Release both weights', table: true, tableTitle: 'Compare the towers', hold: 3.4,
    explain: 'A raised object has gravitational potential energy. When it falls, this energy becomes kinetic energy and drives the pin into the block. A deeper pin means more energy.',
    params: [{ key: 'ma', type: 'range', label: 'Tower A: mass', min: 1, max: 3, step: 1, fmt: v => v + ' kg', def: 1, physical: true }, { key: 'ha', type: 'range', label: 'Tower A: height', min: .2, max: 1, step: .1, dec: 1, unit: 'm', def: .5, physical: true }, { key: 'mb', type: 'range', label: 'Tower B: mass', min: 1, max: 3, step: 1, fmt: v => v + ' kg', def: 1, physical: true }, { key: 'hb', type: 'range', label: 'Tower B: height', min: .2, max: 1, step: .1, dec: 1, unit: 'm', def: 1, physical: true }],
    reads: [{ k: 'pa', label: 'A: potential energy now', c: 'teal' }, { k: 'pb', label: 'B: potential energy now', c: 'teal' }, { k: 'ka', label: 'A: kinetic energy now', c: 'cyan' }, { k: 'kb', label: 'B: kinetic energy now', c: 'cyan' }],
    steps: ['Use 1 kg in both towers. Set A to 0.5 m and B to 1.0 m. Release.', 'Set both heights to 0.5 m and give B 2 kg.', 'Now try 1 kg at 1.0 m against 2 kg at 0.5 m. Predict first.', 'Find another pair of settings with equal energy.'],
    remember: ['Gravitational potential energy: PE = m × g × h, with g = 9.8 m/s².', 'Twice the height or twice the mass: twice the potential energy.', 'Height is measured from a chosen zero level. Here it is the top of the pin.'],
    auto: [{ set: { ma: 1, ha: .5, mb: 1, hb: 1 }, say: 'Same mass, twice the height: twice the energy.' }, { set: { ma: 1, ha: .5, mb: 2, hb: .5 }, say: 'Same height, twice the mass: twice the energy.' }, { set: { ma: 1, ha: 1, mb: 2, hb: .5 }, say: '1 kg at 1.0 m and 2 kg at 0.5 m: equal energy.' }, { set: { ma: 1, ha: 1, mb: 3, hb: 1 }, say: 'Different masses fall together, but B has three times the energy.' }],
    note: 'Slow motion: ¼ of real speed. Simplified: no air resistance, light pin, steady 600 N from the gel. Pushing the pin in adds a little extra fall.',
    build() {
      const s = LAB.stage(), tw = XS.map((x, i) => { s.add('drop', 'tower', [x, 0, 0], { ct: true }); const g = new T.Group(); s.root.add(g); const u = [0, 1, 2].map(k => { const p = K.part('drop', 'unit'); p.position.y = .033 * k; g.add(p); return p; }), gd = K.part('drop', 'guide'); g.add(gd); return { x, g, u, gd, mag: s.add('drop', 'mag', [x, 0, 0]), pin: s.add('drop', 'pin', [x, PT, 0]), beam: LAB.beam(s.root, .17, 0xff8a2a) }; }); tw.forEach(q => q.beam.position.set(q.x, PT, .075));
      const mA = s.meter(XS[0] - .42, .06, 30, [['PE', LAB.PC, 'teal'], ['KE', LAB.KC, 'cyan']]), mB = s.meter(XS[1] + .40, .06, 30, [['PE', LAB.PC, 'teal'], ['KE', LAB.KC, 'cyan']]), mon = s.display(1.02, -.36, -.18);
      const sim = (m, h, t) => { const tf = Math.sqrt(2 * h / G), vi = G * tf, a = (R - m * G) / m, D = m * G * h / (R - m * G), ts = vi / a; let y, v, d = 0; if (t <= 0) { y = h; v = 0; } else if (t < tf) { v = G * t; y = h - G * t * t / 2; } else { const q = Math.min(t - tf, ts); v = Math.max(0, vi - a * q); d = q >= ts ? D : vi * q - a * q * q / 2; if (q >= ts) v = 0; y = -d; } return { y, v, d, D, tf, end: tf + ts, pe: m * G * Math.max(y, 0), ke: .5 * m * v * v, E: m * G * h, m, h }; };
      Object.assign(s, {
        rate: () => .25, cam: LAB.view({ target: [-.10, .78, 0], h: 1.74, w: 3.0, wNarrow: 2.9 }), reset() { const P = s.P; s.tmax = T0 + Math.max(sim(P.ma, P.ha, 0).end, sim(P.mb, P.hb, 0).end) + .06; s.restart(); },
        sync() {
          const P = s.P, t = s.t - T0; s.q = [sim(P.ma, P.ha, t), sim(P.mb, P.hb, t)]; s.q.forEach((q, i) => { const w = tw[i], top = PT + q.h + q.m * .033 + .0065; w.g.position.set(w.x, PT + q.y, 0); w.u.forEach((p, k) => { p.visible = k < q.m; }); w.gd.position.y = q.m * .033 + .0065; w.mag.position.y = top; w.pin.position.y = PT - q.d; }); const [a, b] = s.q; mA.set([a.pe, a.ke]); mB.set([b.pe, b.ke]);
          mon.set([P.ma, P.ha, P.mb, P.hb, a.y.toFixed(3), b.y.toFixed(3)].join(), (g, W, H) => { LAB.bars(g, 100, 110, 560, 490, 30, [['A: PE', a.pe, C.P], ['A: KE', a.ke, C.K], ['B: PE', b.pe, C.P], ['B: KE', b.ke, C.K]]); [a, b].forEach((q, i) => { const x = 800 + i * 230; LAB.txt(g, 'TOWER ' + N[i], x, 70, 40, C.T, 800); LAB.txt(g, 'm g h', x, 160, 34, C.M, 650); LAB.txt(g, F(q.E, 1) + ' J', x, 222, 58, C.P, 800); LAB.txt(g, 'falling at', x, 330, 34, C.M, 650); LAB.txt(g, F(q.v, 1) + ' m/s', x, 390, 48, C.K, 780); LAB.txt(g, 'pin depth', x, 500, 34, C.M, 650); LAB.txt(g, F(q.d * 1000, 0) + ' mm', x, 560, 52, C.E, 800); }); });
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.t - T0, 2) + ' s',
        read() {
          const [a, b] = s.q, f = q => F(q.E, 1), r = b.E / a.E, cmp = Math.abs(r - 1) < 1e-6 ? 'Both weights have the same energy, so the pins go in almost equally deep.' : r > 1 ? `B has ${F(r, r % 1 < .01 ? 0 : 1)} times the energy of A.` : `A has ${F(1 / r, 1 / r % 1 < .01 ? 0 : 1)} times the energy of B.`;
          return { r: { pa: LAB.J(a.pe, 1), pb: LAB.J(b.pe, 1), ka: LAB.J(a.ke, 1), kb: LAB.J(b.ke, 1) }, table: { head: ['Tower', 'm (kg)', 'h (m)', { t: 'm g h (J)', c: 'teal' }, 'Pin (mm)'], rows: [a, b].map((q, i) => [N[i], F(q.m, 0), F(q.h, 1), f(q), s.done ? F(q.d * 1000, 0) : '–']) }, verdict: s.done ? ['equation rest', `A: ${f(a)} J    B: ${f(b)} J`, cmp] : s.t <= T0 ? ['equation', 'PE = m × g × h', `A: ${a.m} × 9.8 × ${F(a.h, 1)} = ${f(a)} J. B: ${b.m} × 9.8 × ${F(b.h, 1)} = ${f(b)} J. Which pin will go deeper?`] : ['equation', 'Potential energy → kinetic energy', 'Going down, each weight loses height and gains speed.'] };
        },
        labels: [0, 1].flatMap(i => [{ cls: 'teal', pr: 7, text: () => `${N[i]}: ${s.q[i].m} kg, ${s.t > T0 ? LAB.J(s.q[i].pe + s.q[i].ke, 1) : F(s.q[i].h, 1) + ' m'}`, at: v => v.set(XS[i], PT + s.q[i].y + s.q[i].m * .033 + (s.t > T0 ? .05 : .10), .04), lift: 12 }, { pr: 5, text: () => s.done ? `Pin ${F(s.q[i].d * 1000, 0)} mm deep` : s.t <= T0 && !i ? 'Zero level (h = 0)' : '', at: v => v.set(XS[i], s.done ? .10 : PT, .08), lift: s.done ? -36 : 8 }]).concat([{ pr: 2, text: () => s.t > T0 ? '' : 'Gel block', at: v => v.set(XS[1], .11, .08), lift: -34 }], mA.labels, mB.labels)
      }); LAB.timed(s); return s;
    }
  });
})();

/* ===== tabs/4-pendulum ===== */
/* A brass ball swings: potential and kinetic energy change into each other and the sum stays the same. */
(function () {
  const LAB = window.LAB, K = LAB.kit, F = LAB.fmt, C = LAB.C, G = 9.8, PV = 1.36, OX = -.42, T0 = .5;
  LAB.tabs.push({
    nav: 'Energy swing', title: 'Conservation of mechanical energy', startLabel: 'Let the ball swing', table: true, tableTitle: 'Three positions', hold: 1.2,
    explain: 'High and still, the ball has only potential energy. Low and fast, it has only kinetic energy. In between it has some of each, and the sum stays the same.',
    params: [{ key: 'h', type: 'range', label: 'Release height h', min: .1, max: .5, step: .05, dec: 2, unit: 'm', def: .4, physical: true }, { key: 'm', type: 'range', label: 'Mass of the brass ball m', min: 2, max: 10, step: 2, fmt: v => v + ' kg', def: 10, physical: true }, { key: 'go', type: 'pad', label: 'Swing on and stop at', options: [{ v: 'top', label: 'Highest point' }, { v: 'mid', label: 'Half the height' }, { v: 'low', label: 'Lowest point' }] }],
    reads: [{ k: 'h', label: 'Height now' }, { k: 'v', label: 'Speed now', c: 'cyan' }, { k: 'p', label: 'Potential energy', c: 'teal' }, { k: 'k', label: 'Kinetic energy', c: 'cyan' }],
    steps: ['Let the ball swing. Watch the two energy tubes trade places.', 'Stop at the lowest point. Is any potential energy left?', 'Stop at half the height. Compare the two energies.', 'Change the mass. Does the speed at the bottom change?'],
    remember: ['Mechanical energy = potential energy + kinetic energy.', 'Without friction or air resistance, mechanical energy stays constant.', 'Falling from height h, all of m × g × h becomes ½ × m × v².'],
    auto: [{ set: { h: .4, m: 10 }, say: 'Potential energy changes to kinetic energy and back again.' }, { set: { h: .2, m: 10 }, say: 'Half the height: half the energy.' }, { set: { h: .4, m: 4 }, say: 'A lighter ball has less energy but moves just as fast.' }],
    note: 'Real speed. Simplified: no air resistance or friction, light wire 1.00 m long.',
    build() {
      const s = LAB.stage(); s.add('pend', 'frame', [OX, 0, 0], { ct: true }); const bob = s.add('pend', 'bob'), wire = LAB.cord(s.root, .0014), beam = LAB.beam(s.root, 1.86, LAB.PC); let th = 0, om = 0, want = null;
      const mt = s.meter(.98, .22, 50, [['PE', LAB.PC, 'teal'], ['KE', LAB.KC, 'cyan']], { k: 1 }), mon = s.display(1.24, -.42, -.22, 1.2);
      const acc = q => -G * Math.sin(q), rk = h => { const k1 = om, l1 = acc(th), k2 = om + h / 2 * l1, l2 = acc(th + h / 2 * k1), k3 = om + h / 2 * l2, l3 = acc(th + h / 2 * k2), k4 = om + h * l3, l4 = acc(th + h * k3); th += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); om += h / 6 * (l1 + 2 * l2 + 2 * l3 + l4); }, hgt = () => 1 - Math.cos(th);
      Object.assign(s, {
        cam: LAB.view({ target: [-.02, .76, 0], h: 1.72, w: 3.05, wNarrow: 3.0 }), restart() { s.t = 0; s.done = false; }, reset() { th = -Math.acos(1 - s.P.h); om = 0; want = null; s.at = null; s.restart(); }, manual() { s.reset(); },
        action(k, v) { want = v; s.at = null; if (s.t < T0) s.t = T0; return 'play'; },
        step(dt) { s.at = null; const auto = LAB.app.mode === 'auto'; let q = dt; if (s.t < T0) { const w = Math.min(q, T0 - s.t); s.t += w; q -= w; } while (q > 1e-9) { const h = Math.min(q, .001), o0 = om, h0 = hgt(), t0 = th; rk(h); s.t += h; q -= h; const H = s.P.h; if (want && (want === 'top' ? o0 * om < 0 && Math.abs(o0) > 0 : want === 'low' ? t0 * th <= 0 : (h0 - H / 2) * (hgt() - H / 2) <= 0)) { s.at = want; if (want === 'low') { om = Math.sign(om) * Math.sqrt(2 * G * H); th = 0; } if (want === 'top') { th = Math.sign(th) * Math.acos(1 - H); om = 0; } if (want === 'mid') { th = Math.sign(th) * Math.acos(1 - H / 2); om = Math.sign(om) * Math.sqrt(G * H); } want = null; LAB.app.playing = false; break; } } s.done = s.t > (auto ? 6.6 : 120); if (s.at) setTimeout(() => LAB.app.syncUI(), 0); },
        sync() {
          const { m, h } = s.P, r = Math.cbrt(3 * m / (4 * Math.PI * 8500)), x = OX + Math.sin(th), y = PV - Math.cos(th); s.r = r; s.x = x; s.y = y; s.h = Math.min(h, hgt()); s.E0 = m * G * h; s.pe = m * G * s.h; s.ke = s.E0 - s.pe; s.v = Math.sqrt(2 * s.ke / m);
          bob.position.set(x, y, 0); bob.scale.setScalar(r); bob.rotation.z = th; const c = 1 - r * 1.2; wire.set([OX, PV, 0], [OX + Math.sin(th) * c, PV - Math.cos(th) * c, 0]); beam.position.set(OX, PV - 1 + h, -.055); beam.scale.y = 1; mt.set([s.pe, s.ke]);
          mon.set([m, h, s.h.toFixed(3)].join(), (g, W, H) => { LAB.bars(g, 100, 110, 600, 490, 50, [['Potential', s.pe, C.P], ['Kinetic', s.ke, C.K], ['Total', s.E0, C.T]]); LAB.big(g, 950, 110, 'HEIGHT', F(s.h, 2) + ' m', C.P); LAB.big(g, 950, 310, 'SPEED', F(s.v, 2) + ' m/s', C.K); LAB.big(g, 950, 510, 'TOTAL', LAB.J(s.E0, 1), C.T); });
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.t - T0) + ' s',
        read() {
          const { m, h } = s.P, E = s.E0, V = Math.sqrt(2 * G * h), a = F(s.pe, 1), b = F(+E.toFixed(1) - +s.pe.toFixed(1), 1), t = { top: ['Highest point: all potential energy', 'The ball stops for an instant, so its kinetic energy is zero.'], mid: ['Half the height: half and half', 'Half of the potential energy has become kinetic energy.'], low: ['Lowest point: all kinetic energy', `m × g × h = ½ × m × v², so v = √(2 × g × h) = ${F(V, 2)} m/s.`] }[s.at];
          return { r: { h: F(s.h, 2) + ' m', v: F(s.v, 2) + ' m/s', p: a + ' J', k: b + ' J' }, table: { head: ['Position', { t: 'PE (J)', c: 'teal' }, { t: 'KE (J)', c: 'cyan' }, 'Total (J)'], rows: [['Highest', F(E), F(0), F(E)], ['Half height', F(E / 2), F(E / 2), F(E)], ['Lowest', F(0), F(E), F(E)]] }, verdict: t ? ['equation rest', t[0], t[1]] : ['equation', `${a} J + ${b} J = ${F(E)} J`, s.t <= T0 ? 'The ball is held at rest. All its mechanical energy is potential energy.' : 'Potential energy + kinetic energy = total. The total does not change.'] };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => `${F(s.v, 1)} m/s`, at: v => v.set(s.x, s.y + s.r, .02), lift: 16 }, { cls: 'teal', pr: 5, text: () => `Release height ${F(s.P.h, 2)} m`, at: v => v.set(OX + .55, PV - 1 + s.P.h, -.05), lift: 8 }, { pr: 4, text: 'Lowest level: h = 0', at: v => v.set(OX, .30, -.06), lift: -30 }, { pr: 3, text: () => s.t > T0 ? '' : 'Pivot', at: v => v.set(OX, PV, .05), lift: 16 }, ...mt.labels]
      }); s.t = 0; s.done = false; return s;
    }
  });
})();

/* ===== tabs/5-where does energy go ===== */
/* A pod slides on a rail with a hill in the middle. Friction changes mechanical energy to thermal energy. */
(function () {
  const LAB = window.LAB, K = LAB.kit, F = LAB.fmt, C = LAB.C, G = 9.8, M = 1, V0 = .16, HILL = .35, T0 = .15;
  const yOf = x => { const a = Math.abs(x); return a > .62 ? .4 * (1 - Math.cos(Math.PI * (a - .62) / .68)) : HILL / 2 * (1 + Math.cos(Math.PI * a / .62)); }, dy = x => { const a = Math.abs(x), g = a > .62 ? .4 * Math.PI / .68 * Math.sin(Math.PI * (a - .62) / .68) : -HILL / 2 * Math.PI / .62 * Math.sin(Math.PI * a / .62); return x < 0 ? -g : g; };
  LAB.tabs.push({
    nav: 'Where does it go?', title: 'Friction and conservation of energy', startLabel: 'Release the pod', table: true, tableTitle: 'Energy account', hold: 2.6,
    explain: 'With friction, a moving object loses mechanical energy. That energy is not destroyed. It becomes thermal energy, and the rail and the pod get slightly warmer.',
    params: [{ key: 'h', type: 'range', label: 'Release height h', min: .3, max: .75, step: .05, dec: 2, unit: 'm', def: .75, physical: true }, { key: 'f', type: 'range', label: 'Friction force f', min: 0, max: 2, step: .25, dec: 2, unit: 'N', def: 1, physical: true }],
    reads: [{ k: 'p', label: 'Potential energy', c: 'teal' }, { k: 'k', label: 'Kinetic energy', c: 'cyan' }, { k: 'q', label: 'Thermal energy', c: 'amber' }, { k: 'v', label: 'Speed now' }],
    steps: ['Set friction to 0. How high does the pod climb on the far side?', 'Set friction to 1 N. Follow the thermal energy as the pod moves.', 'The hill is 0.35 m high. Release from 0.30 m. Can the pod cross it?', 'With 1 N of friction, find the lowest release height that still crosses the hill.'],
    remember: ['Law of conservation of energy: energy cannot be created or destroyed, only changed from one form to another.', 'Friction changes mechanical energy to thermal energy.', 'Potential + kinetic + thermal energy = the same total at every moment.'],
    auto: [{ set: { h: .75, f: 0 }, say: 'No friction: the pod climbs back to its release height.' }, { set: { h: .75, f: 1 }, say: 'With friction, the pod slows down and energy becomes thermal.' }, { set: { h: .3, f: 0 }, say: 'Released below the top of the hill: not enough energy to cross.' }, { set: { h: .75, f: 2 }, say: 'More friction: the pod stops sooner.' }],
    note: 'Slow motion: 0.4 of real speed. Simplified: 1 kg pod, steady friction force, no air resistance.',
    build() {
      const s = LAB.stage(); s.add('rail', 'frame', [0, 0, 0], { ct: true }); const car = s.add('rail', 'car', [0, 0, 0], { swap: { ceramic: K.material('orange', 'rail') } }); car.scale.set(1.4, 1.4, 1.15); const beam = LAB.beam(s.root, 2.62, LAB.PC, .0013); const mt = s.meter(-.62, -.58, 8, [['Potential', LAB.PC, 'teal'], ['Kinetic', LAB.KC, 'cyan'], ['Thermal', LAB.HC, 'amber']], { up: true, k: 1 }), mon = s.display(.34, -.66, -.06, 1.35); let x = 0, v = 0, D = 0, still = 0;
      const start = h => { let a = -1.3, b = -.62; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (yOf(m) > h) a = m; else b = m; } return (a + b) / 2; };
      Object.assign(s, {
        rate: () => .4, cam: LAB.view({ target: [0, .68, 0], h: 1.5, w: 3.15, wNarrow: 3.1, dir: [-.12, .12, 1] }), restart() { s.t = 0; s.done = false; }, reset() { x = start(s.P.h); v = 0; D = 0; still = 0; s.over = false; s.top = 0; s.restart(); },
        step(dt) {
          s.t += dt; if (s.t < T0) return; const f = s.P.f, n = Math.ceil(dt / .0002), h = dt / n;
          for (let i = 0; i < n; i++) { const g = dy(x), L = Math.hypot(1, g), gt = -G * g / L; if (v === 0 && Math.abs(gt) * M <= f) { still += h; continue; } const sg = v === 0 ? Math.sign(gt) : Math.sign(v), w = v + (gt - f / M * sg) * h; if (v !== 0 && w * v < 0) { v = 0; continue; } const dx = (v + w) / 2 * h; v = w; D += Math.abs(dx); x += dx / L; const e = G * s.P.h - G * yOf(x) - f * D / M; v = e > 0 ? Math.sign(v) * Math.sqrt(2 * e) : 0; if (x > 0) s.over = true; if (x > .62) s.top = Math.max(s.top, yOf(x)); }
          const auto = LAB.app.mode === 'auto'; s.done = still > .15 || s.t > (f === 0 ? (auto ? 3.6 : 60) : (auto ? 5 : 60));
        },
        sync() {
          const { h, f } = s.P, y = s.y = yOf(x); s.x = x; s.E0 = M * G * h; s.q = f * D; s.pe = Math.min(M * G * y, s.E0 - s.q); s.ke = v === 0 ? Math.max(0, s.E0 - s.pe - s.q) : s.E0 - s.pe - s.q; if (v === 0 && f > 0) { s.pe = s.E0 - s.q; s.ke = 0; } s.v = Math.sqrt(2 * Math.max(0, s.ke) / M); s.still = still > 0;
          car.position.set(x, V0 + y, 0); car.rotation.z = Math.atan(dy(x)); beam.position.set(0, V0 + h, -.07); mt.set([s.pe, s.ke, s.q]);
          mon.set([h, f, x.toFixed(3), s.q.toFixed(2)].join(), (g, W, H) => { LAB.bars(g, 100, 110, 640, 490, 8, [['Potential', s.pe, C.P], ['Kinetic', s.ke, C.K], ['Thermal', s.q, C.H]]); LAB.big(g, 960, 110, 'TOTAL', LAB.J(s.E0), C.T); LAB.big(g, 960, 310, 'MECHANICAL', LAB.J(s.pe + s.ke), C.K); LAB.big(g, 960, 510, 'THERMAL', LAB.J(s.q), C.H); });
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.t - T0, 1) + ' s',
        read() {
          const { h, f } = s.P, E = +s.E0.toFixed(2), p = +s.pe.toFixed(2), q = +s.q.toFixed(2), k = Math.max(0, E - p - q);
          return { r: { p: LAB.J(p), k: LAB.J(k), q: LAB.J(q), v: F(s.v, 2) + ' m/s' }, table: { head: ['Energy', 'At release (J)', 'Now (J)'], rows: [['Potential', F(E, 2), F(p, 2)], ['Kinetic', F(0, 2), F(k, 2)], ['Thermal', F(0, 2), F(q, 2)], ['Total', F(E, 2), F(E, 2)]] }, verdict: s.t <= T0 ? ['equation', `Energy at release: ${LAB.J(E)}`, `The pod needs 1 × 9.8 × 0.35 = 3.43 J to stand on top of the hill. Will it cross?`] : s.still ? ['equation rest', 'The pod has stopped', `${LAB.J(q)} has become thermal energy${p > .02 ? ` and ${LAB.J(p)} is still potential energy` : ''}. The total is still ${LAB.J(E)}.`] : ['equation', `${F(p, 2)} + ${F(k, 2)} + ${F(q, 2)} = ${F(E, 2)} J`, s.over ? (f ? `The pod crossed the hill. ${F(f, 2)} N of friction keeps changing its energy to thermal energy.` : 'The pod crossed the hill. Without friction, mechanical energy stays constant.') : s.t > 1.2 && x < -.02 && x > -1.25 ? (f ? 'It has not crossed the hill. Friction is taking away its mechanical energy.' : 'It has not crossed the hill: it was released below the top.') : 'Potential energy is changing to kinetic energy.'] };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => `${F(s.v, 1)} m/s`, at: v => v.set(s.x, V0 + s.y + .06, 0), lift: 18 }, { cls: 'teal', pr: 5, text: () => `Release height ${F(s.P.h, 2)} m`, at: v => v.set(-.98, V0 + s.P.h, -.07), lift: 10 }, { pr: 4, text: 'Hill 0.35 m', at: v => v.set(0, V0 + .20, .03), lift: -30 }, { cls: 'amber', pr: 6, text: () => s.q > .05 ? `Friction → ${LAB.J(s.q)} thermal` : '', at: v => v.set(.62, .12, .1), lift: -30 }, ...mt.labels]
      }); s.t = 0; s.done = false; return s;
    }
  });
})();

/* ===== tabs/6-challenge ===== */
/* A spring launcher sends a sealed capsule up a glass tube. Five missions with E = m g h and KE = ½ m v². */
(function () {
  const LAB = window.LAB, K = LAB.kit, T = THREE, F = LAB.fmt, C = LAB.C, G = 9.8, Y0 = .36, X = -.42, KS = 1320, CAP = 1.036, T0 = .4, got = new Set();
  const MIS = {
    1: { n: 'Reach the ring', q: 'The capsule has a mass of 0.5 kg. Give it just enough energy to reach the green ring at 0.80 m.', h: .8, fix: { m: .5 }, use: ['e'], eff: 'E = m × g × h = 0.5 × 9.8 × 0.80 = 3.92 J, so 3.9 J is right.' },
    2: { n: 'Choose the mass', q: 'The spring gives 5.88 J. Choose the mass that rises exactly 0.60 m.', h: .6, fix: { e: 5.88 }, use: ['m'], eff: 'm = E ÷ (g × h) = 5.88 ÷ (9.8 × 0.60) = 1.00 kg.' },
    3: { n: 'Speed at launch', q: 'A 0.5 kg capsule leaves the spring with 4.0 J of kinetic energy. How fast is it moving at that moment?', h: null, fix: { m: .5, e: 4 }, ans: 4, use: ['av'], tol: .051, eff: 'v² = 2 × KE ÷ m = 2 × 4.0 ÷ 0.5 = 16, so v = 4.0 m/s.' },
    4: { n: 'Halfway up', q: 'A 0.5 kg capsule gets 3.92 J and rises 0.80 m. What is its kinetic energy at the ring, 0.40 m up?', h: .4, fix: { m: .5, e: 3.92 }, ans: 1.96, use: ['ak'], tol: .06, eff: 'PE at 0.40 m = 0.5 × 9.8 × 0.40 = 1.96 J. KE = 3.92 − 1.96 = 1.96 J.' },
    5: { n: 'Mystery capsule', q: 'The spring gives the sealed capsule 2.94 J. Launch it, read the greatest height, and find its mass.', h: null, fix: { m: .75, e: 2.94 }, ans: .75, use: ['am'], tol: .026, eff: 'm = E ÷ (g × h) = 2.94 ÷ (9.8 × 0.40) = 0.75 kg.' }
  };
  const ANS = { 3: 'av', 4: 'ak', 5: 'am' };
  LAB.tabs.push({
    nav: 'Challenge', title: 'Use what you know about energy', startLabel: 'Launch', pips: 5, hold: 2.6, explain: 'A squeezed spring stores elastic potential energy. When released, it gives that energy to the capsule. Work out the answer first, then test it.',
    params: [{ key: 'q', type: 'choice', label: 'Mission', def: 1, physical: true, options: [1, 2, 3, 4, 5].map(v => ({ v, label: String(v) })) }, { key: 'e', type: 'range', label: 'Energy given to the capsule E', min: .5, max: 8, step: .1, dec: 1, unit: 'J', def: 2, physical: true, show: s => s.M().use.includes('e') }, { key: 'm', type: 'range', label: 'Mass of the capsule m', min: .25, max: 1.5, step: .25, dec: 2, unit: 'kg', def: .5, physical: true, show: s => s.M().use.includes('m') }, { key: 'av', type: 'range', label: 'Your answer: speed', min: 1, max: 8, step: .1, dec: 1, unit: 'm/s', def: 1, show: s => s.P.q === 3 }, { key: 'ak', type: 'range', label: 'Your answer: kinetic energy', min: 0, max: 5, step: .02, dec: 2, unit: 'J', def: 0, show: s => s.P.q === 4 }, { key: 'am', type: 'range', label: 'Your answer: mass', min: .25, max: 1.5, step: .05, dec: 2, unit: 'kg', def: .25, show: s => s.P.q === 5 }, { key: 'chk', type: 'pad', label: 'Check', show: s => !!s.M().ans, options: [{ v: 'check', label: 'Check my answer' }] }, { key: 'go', type: 'pad', label: 'Continue', options: [{ v: 'next', label: 'Next mission' }] }],
    reads: [{ k: 'k', label: 'Kinetic energy now', c: 'cyan' }, { k: 'p', label: 'Potential energy now', c: 'teal' }, { k: 'h', label: 'Greatest height' }, { k: 't', label: 'Target' }],
    steps: ['Read the mission.', 'Choose the right relation: PE = m × g × h or KE = ½ × m × v².', 'Set your value and launch.', 'In missions 3 to 5, set your answer and check it.'],
    remember: ['PE = m × g × h and KE = ½ × m × v².', 'Going up, kinetic energy becomes potential energy.', 'At the greatest height the kinetic energy is zero, so m × g × h equals the energy given.'],
    auto: [{ set: { q: 1, e: 2 }, say: '2 J is not enough for 0.5 kg to reach the ring.' }, { set: { q: 1, e: 3.9 }, say: '3.9 J is just right: 0.5 × 9.8 × 0.80 = 3.92 J.' }, { set: { q: 4 }, say: 'How much kinetic energy is left at the ring?' }, { set: { q: 5 }, say: 'Can you find the mass from the height?' }],
    note: 'Slow motion: ½ of real speed. Simplified: no friction or air resistance, light spring. h = 0 is where the capsule leaves the spring.',
    build() {
      const s = LAB.stage(); s.M = () => MIS[s.P.q]; s.add('launch', 'frame', [X, 0, 0], { ct: true }); const lab = K.screen(260, 176, 1.1), can = s.add('launch', 'can', [X, Y0, 0], { swap: { canlabel: lab } }), pl = s.add('launch', 'plunger', [X, Y0, 0]), coil = s.add('launch', 'coil', [X, .072, 0]), ring = s.add('launch', 'target', [X, 1, 0]), mark = K.mesh(new T.TorusGeometry(.0635, .0016, 8, 72).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: 0, emissive: 0xffa51f, emissiveIntensity: 2 }), [X, 1, 0], false); s.root.add(mark);
      const mt = s.meter(-1.12, .05, 8, [[() => 'Potential', LAB.PC, 'teal'], ['Kinetic', LAB.KC, 'cyan']]), mon = s.display(.62, -.26, -.14, 1.35); let y = 0, v = 0, ph = 0, rest = 0, c0 = 0;
      const val = k => s.M().fix[k] === undefined ? s.P[k] : s.M().fix[k]; s.val = val; const secret = k => s.res !== true && (k === 'm' ? s.P.q === 5 : k === 'k' ? s.P.q === 4 : k === 'v' ? s.P.q === 3 : false);
      Object.assign(s, {
        rate: () => .5, passed: () => got, cam: LAB.view({ target: [-.12, .77, 0], h: 1.70, w: 2.9, wNarrow: 2.6 }), restart() { s.t = 0; s.done = false; },
        reset() { s.res = null; s.top = 0; s.cap = false; ph = 0; rest = 0; v = 0; const m = val('m'), e = val('e'); c0 = (m * G + Math.sqrt(m * m * G * G + 2 * KS * e)) / KS; y = -c0; s.restart(); }, fresh() { Object.assign(s.P, { e: .5, m: .25, av: 1, ak: 0, am: .25 }); s.reset(); }, manual() { s.fresh(); }, onParam(k) { if (k === 'q') s.fresh(); if (k[0] === 'a') s.res = null; },
        action(k, a) { if (a === 'next') { s.P.q = s.P.q % 5 + 1; s.fresh(); return 'stop'; } if (s.P.q === 5 && !(ph >= 2)) { s.res = 'run'; return; } s.res = Math.abs(s.P[ANS[s.P.q]] - s.M().ans) < s.M().tol; if (s.res) got.add(s.P.q); },
        step(dt) {
          s.t += dt; if (s.t < T0) return; const m = val('m'), n = Math.ceil(dt / .0002), h = dt / n;
          for (let i = 0; i < n; i++) { // squeezed spring, free flight, then a soft landing on the damped spring
            if (ph === 0) { const a = -KS * y / m - G; v += a * h; y += v * h; if (y >= 0) { ph = 1; v = Math.sqrt(2 * val('e') / m); } }
            else if (ph === 1) { y += v * h - G * h * h / 2; v -= G * h; if (y > CAP) { y = CAP; v = 0; s.cap = true; } s.top = Math.max(s.top, y); if (v <= 0) { ph = 2; if (!s.cap) s.top = val('e') / (m * G); judge(); } }
            else { const a = (y < 0 ? -KS * y / m - 2 * Math.sqrt(KS * m) * v / m : 0) - G; v += a * h; y += v * h; if (y < 0) rest += h; }
          }
          if (rest > .35) s.done = true;
        },
        sync() {
          const m = s.M(), M = val('m'), e = s.e = val('e'); s.y = y; s.pe = M * G * Math.max(0, y); s.ke = ph === 1 || (ph === 2 && y > 0) ? (s.cap ? .5 * M * v * v : Math.max(0, e - s.pe)) : .5 * M * v * v; const p = Math.min(y, 0); can.position.y = Y0 + y; pl.position.y = Y0 + (ph === 1 || y > 0 ? 0 : p); const H = Y0 - .030 - .072 + (y > 0 ? 0 : p); coil.scale.y = H / .20;
          ring.visible = m.h !== null; if (m.h !== null) ring.position.y = Y0 + m.h; mark.visible = s.top > .01; mark.position.y = Y0 + s.top; mt.set(secret('k') || secret('m') ? [0, 0] : [s.pe, s.ke]);
          const mt1 = secret('m') ? '? kg' : F(M, 2) + ' kg'; lab.set(mt1, (g, W, Q) => { LAB.txt(g, mt1, W / 2, Q / 2 + 3, 72, '#ffd27a', 800); });
          mon.set([s.P.q, e, M, y.toFixed(3), s.top.toFixed(3), s.res].join(), (g, W, Q) => { LAB.txt(g, `Mission ${s.P.q}: ${m.n}`, W / 2, 64, 54, C.T, 780); LAB.big(g, W * .25, 190, 'ENERGY GIVEN', LAB.J(e), C.E); LAB.big(g, W * .75, 190, 'MASS', mt1, C.T); LAB.big(g, W * .25, 400, 'HEIGHT NOW', F(Math.max(0, y), 2) + ' m', C.P); LAB.big(g, W * .75, 400, 'GREATEST HEIGHT', s.top ? F(s.top, 2) + ' m' : '– –', C.E); if (s.res === true) LAB.txt(g, 'CORRECT', W / 2, 620, 66, '#7fe0a0', 800); });
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.t - T0, 2) + ' s',
        read() {
          const m = s.M(); let w = ['equation', `Mission ${s.P.q}: ${m.n}`, m.q];
          if (s.res === true) w = ['equation rest', `Mission ${s.P.q} complete`, m.eff]; else if (s.res === 'run') w = ['equation', 'Launch the capsule first', 'You need the greatest height to find the mass.'];
          else if (s.res === false) w = ['equation', 'Not yet', s.cap ? 'The capsule hit the top cap. That is far too much energy for this height.' : s.P.q === 1 ? `It rose ${F(s.top, 2)} m. The ring is at 0.80 m. Use ${s.top > .8 ? 'less' : 'more'} energy.` : s.P.q === 2 ? `It rose ${F(s.top, 2)} m. The ring is at 0.60 m. Use a ${s.top > .6 ? 'heavier' : 'lighter'} capsule.` : s.P.q === 3 ? 'Start from KE = ½ × m × v². Find v² first, then its square root.' : s.P.q === 4 ? 'Find the potential energy at 0.40 m. The rest is kinetic.' : 'Use m = E ÷ (g × h).'];
          else if (s.P.q === 5 && ph >= 2) w = ['equation', `E = 2.94 J, h = ${F(s.top, 2)} m`, 'Set your answer for the mass, then check it.'];
          return { r: { k: secret('k') || secret('m') ? '?' : LAB.J(s.ke), p: secret('k') || secret('m') ? '?' : LAB.J(s.pe), h: s.top ? F(s.top, 2) + ' m' : '–', t: { 1: '0.80 m', 2: '0.60 m', 3: 'find v', 4: 'find KE', 5: 'find m' }[s.P.q] }, verdict: w };
        },
        labels: [{ cls: 'cyan', pr: 7, text: () => secret('m') ? 'Capsule ? kg' : `Capsule ${F(val('m'), 2)} kg`, at: q => q.set(X - .05, Y0 + s.y + .05, .02), lift: 12 }, { pr: 6, text: () => s.M().h === null ? '' : (s.P.q === 4 ? 'Ring at ' : 'Target ') + F(s.M().h, 2) + ' m', at: q => q.set(X + .08, Y0 + s.M().h, .03), lift: 10 }, { cls: 'gold', pr: 5, text: () => s.top > .01 ? `Greatest height ${F(s.top, 2)} m` : '', at: q => q.set(X - .06, Y0 + s.top, .03), lift: 26 }, { pr: 4, text: () => s.t > T0 ? '' : 'Squeezed spring', at: q => q.set(X, .15, .08), lift: -40 }, ...mt.labels]
      }); const judge = () => { const m = s.M(); if (m.ans) return; s.res = !s.cap && Math.abs(s.top - m.h) < .012; if (s.res && LAB.app.mode === 'manual') got.add(s.P.q); }; s.t = 0; s.done = false; return s;
    }
  });
})();
/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['forms', 'kinetic', 'potential', 'swing', 'friction', 'challenge'];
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
    const m = $('msg'); m.hidden = false; m.textContent = 'Setting up the energy hall…';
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

