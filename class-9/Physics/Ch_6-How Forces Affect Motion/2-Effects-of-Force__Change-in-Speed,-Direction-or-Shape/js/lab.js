/* Effects of force lab. Needs three.js r128 (three.min.js). Includes three.js r128 example add-ons (MIT). */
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

  function envScene() { // light panels of the laboratory, used only for reflections
    const s = new T.Scene(), add = (c, i, w, h, p) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){gl_FragColor=vec4(mix(vec3(.022,.03,.042),vec3(.12,.16,.21),smoothstep(-.3,1.,p.y)),1.);\n#include <encodings_fragment>\n}' })));
    add(0xffffff, 9, 9, 3, [4, 11, 6]); add(0xe6f4ff, 7, 12, 1.2, [-3, 12, -2]); add(0x9fdcff, 5, 1, 9, [-13, 4, 3]); add(0x9fdcff, 4, 1, 9, [13, 4, -2]); add(0xd6e8f5, 1.2, 12, 2, [0, 1.5, -13]); add(0xcfe8ff, 3, 1.2, 8, [9, 5, 11]);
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
      s.add(new T.HemisphereLight(0xb9d6ee, 0x1c232c, .3));
      const k = new T.DirectionalLight(0xfff4e6, 1.2), L = span; k.position.set(-L * .32, L * .95, L * .5); k.castShadow = true;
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
    ctl.enableDamping = !flying; ctl.update(); // no leftover spin while the view returns home
  };
  E.render = () => {
    if (!sim || E.lost) return; const n = sim.views ? sim.views.length : 1, w = rt.width, h = rt.height; R.info.reset();
    const Hs = n > 1 ? H - barH : H; // split views stop above the control bar
    cam.aspect = W / (Hs / n);
    if (n === 1) { const [a, b] = insets(); cam.setViewOffset(W, H, 0, (b - a) / 2, W, H); } else cam.clearViewOffset();
    cam.near = ctl.maxDistance * .012; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (sim.cull) sim.cull(cam.position); const mir = sim.mirror && lvl < 1; E.mirror.on.value = mir ? 1 : 0; R.shadowMap.autoUpdate = true; if (mir) { drawMirror(); R.shadowMap.autoUpdate = false; } R.setRenderTarget(rt); rt.scissorTest = false; R.clear();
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

/* ===== models/parts ===== */
/* Shared materials, display screens, arrows and the view through the windows. */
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
  LAB.city = city; LAB.std = std; LAB.phy = phy;
})();

/* ===== models/glassware ===== */
/* Bench instruments and glassware. Every function adds its parts to a batch, standing on (x, y, z). */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, W = LAB.ware = {}, one = [1, 1, 1];
  const glass = () => M.glass(0xd6eef8, .2), liq = c => LAB.phy('liq' + c, { color: c, roughness: .06, transparent: true, opacity: .74, clearcoat: 1, depthWrite: false });
  W.flask = (b, x, y, z, k = 1, c = 0x2f9fe0) => { // conical flask, 250 mL shape
    b.add(K.once('w-fl', () => K.lathe([[0, 0], [.04, 0], [.043, .004], [.041, .014], [.016, .092], [.0145, .1], [.0145, .128], [.018, .132]], 40)), glass(), [x, y, z], [0, 0, 0], [k, k, k]);
    b.add(K.once('w-fll', () => K.lathe([[0, .003], [.0405, .003], [.0395, .014], [.0275, .055], [0, .055]], 40)), liq(c), [x, y, z], [0, 0, 0], [k, k, k]);
  };
  W.beaker = (b, x, y, z, k = 1, c = 0xffb347) => {
    b.add(K.once('w-bk', () => K.lathe([[0, 0], [.034, 0], [.037, .004], [.037, .096], [.041, .1]], 40)), glass(), [x, y, z], [0, 0, 0], [k, k, k]);
    if (c) b.add(K.once('w-bkl', () => K.lathe([[0, .003], [.0352, .003], [.0352, .058], [0, .058]], 40)), liq(c), [x, y, z], [0, 0, 0], [k, k, k]);
  };
  W.cylinder = (b, x, y, z, c = 0x38d39f) => {
    b.add(K.once('w-cyb', () => K.lathe([[0, 0], [.034, 0], [.034, .006], [.014, .012], [0, .012]], 6)), M.shell(0x4aa3d8), [x, y, z]);
    b.add(K.once('w-cy', () => K.lathe([[0, .01], [.0135, .01], [.0135, .25], [.016, .256]], 32)), glass(), [x, y, z]).add(K.once('w-cyl', () => K.lathe([[0, .012], [.0125, .012], [.0125, .15], [0, .15]], 32)), liq(c), [x, y, z]);
  };
  W.bottle = (b, x, y, z, k = 1, c = 0x6b3b16, cap = 0x1f74d6) => {
    b.add(K.once('w-bo', () => K.lathe([[0, 0], [.038, 0], [.041, .004], [.041, .1], [.034, .118], [.017, .13], [.017, .142], [0, .142]], 32)), LAB.phy('bo' + c, { color: c, roughness: .12, clearcoat: 1, metalness: 0 }), [x, y, z], [0, 0, 0], [k, k, k]);
    b.add(K.once('w-boc', () => K.cyl(.0205, .0205, .024, 28)), M.satin(cap), [x, y + .15 * k, z], [0, 0, 0], [k, k, k]).add(K.once('w-bol', () => new T.CylinderGeometry(.0428, .0428, .05, 28, 1, true, -.9, 1.8)), M.satin(0xeef3f7), [x, y + .055 * k, z], [0, 0, 0], [k, k, k]);
  };
  W.tubes = (b, x, y, z) => {
    for (const e of [.035, .095]) b.add(K.rbox(.3, .01, .07, .004, 1), M.shell(0xdfe7ee), [x, y + e, z]); for (const s of [-1, 1]) b.add(K.rbox(.012, .11, .07, .004, 1), M.shell(0xdfe7ee), [x + s * .145, y + .055, z]);
    [0xe0405a, 0xffb347, 0x35c98f, 0x2f9fe0, 0x8a5be0, 0x35c98f].forEach((c, i) => { const q = x - .11 + i * .044; b.add(K.once('w-tt', () => K.lathe([[0, 0], [.006, .002], [.009, .009], [.009, .14], [.0105, .142]], 20)), glass(), [q, y + .006, z]).add(K.once('w-ttl', () => K.lathe([[0, .001], [.0075, .009], [.0075, .07], [0, .07]], 16)), liq(c), [q, y + .006, z]); });
  };
  W.microscope = (b, x, y, z, ry = 0) => {
    const c = Math.cos(ry), s = Math.sin(ry), at = (g, m, px, py, pz, rz = 0) => { const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, rz)))); b.add(g, m, [x + px * c + pz * s, y + py, z - px * s + pz * c], [e.x, e.y, e.z]); }, w = M.shell(0xeaf0f4), d = M.black();
    at(K.rbox(.24, .045, .17, .018), w, 0, .023, 0); at(K.once('w-ma', () => K.extrude([[-.11, .04], [-.045, .04], [-.05, .2], [-.03, .28], [.07, .3], [.07, .34], [-.06, .345], [-.1, .29], [-.115, .16]], .062, .012)), w, 0, 0, 0);
    at(K.rbox(.15, .014, .14, .005), d, .03, .15, 0); at(K.cyl(.028, .034, .05, 28), d, .045, .115, 0); at(K.cyl(.034, .03, .03, 28), M.steel(), .045, .29, 0);
    for (const [q, r] of [[0, 0], [.024, .35], [-.024, -.35]]) at(K.cyl(.0075, .011, .06, 18), M.steel(), .045 + q, .255, 0, r); at(K.cyl(.017, .019, .13, 24), d, -.02, .4, .022, .6); at(K.cyl(.017, .019, .13, 24), d, -.02, .4, -.022, .6); at(K.rbox(.09, .05, .08, .02), w, .01, .35, 0);
    for (const e of [-1, 1]) at(K.zcyl(.024, .024, .02, 28), d, -.08, .1, e * .042); at(K.cyl(.014, .014, .006, 20), M.white(2.4), .045, .049, 0);
  };
  W.scope = (b, x, y, z) => {
    b.add(K.rbox(.4, .24, .2, .02), M.shell(0x5a6b7e), [x, y + .13, z]).add(K.rbox(.385, .22, .02, .008), M.black(), [x, y + .13, z + .095]);
    b.add(new T.PlaneGeometry(.23, .16), LAB.wave(0), [x - .06, y + .14, z + .111], [0, 0, 0], one, true); for (let i = 0; i < 6; i++) b.add(K.zcyl(.011, .012, .014, 20), M.steel(), [x + .085 + (i % 2) * .05, y + .19 - (i >> 1) * .05, z + .11]);
    for (let i = 0; i < 4; i++) b.add(K.zcyl(.008, .008, .02, 16), M.metal(0xd8b25a, .3), [x - .14 + i * .05, y + .038, z + .11]);
  };
  W.centrifuge = (b, x, y, z) => { b.add(K.lathe([[0, 0], [.15, 0], [.16, .02], [.16, .13], [.13, .19], [.05, .215], [0, .217]], 48), M.shell(0xe6edf2), [x, y, z]).add(new T.TorusGeometry(.158, .004, 8, 60), M.cyan(1.5), [x, y + .135, z], [Math.PI / 2, 0, 0], one, true).add(K.rbox(.12, .05, .03, .008), M.black(), [x, y + .06, z + .152]).add(K.box(.07, .02, .004), M.cyan(1.3), [x, y + .063, z + .169], [0, 0, 0], one, true); };
  W.tap = (b, x, y, z) => { b.add(K.rbox(.56, .03, .4, .02), M.steel(), [x, y - .005, z]).add(K.rbox(.48, .012, .32, .005), M.black(), [x, y + .008, z]).add(K.tube([[0, 0, -.17], [0, .2, -.17], [0, .33, -.15], [0, .36, -.07], [0, .3, -.01]], .012, 50, 14, false, .5), M.chrome(), [x, y, z]).add(K.cyl(.022, .026, .05, 24), M.chrome(), [x, y + .02, z - .17]); };
  W.stool = (b, x, z) => { // y = 0 is the floor
    b.add(K.cyl(.17, .165, .05, 48), M.rubber(), [x, .62, z]).add(new T.TorusGeometry(.168, .006, 8, 60), M.cyan(1.2), [x, .6, z], [Math.PI / 2, 0, 0], one, true).add(K.cyl(.025, .025, .5, 24), M.chrome(), [x, .34, z]).add(K.cyl(.04, .05, .1, 24), M.black(), [x, .1, z]); for (let i = 0; i < 5; i++) { const a = i * K.TAU / 5; b.add(K.rbox(.26, .03, .045, .012, 1), M.shell(0xb7c2cc), [x + .13 * Math.cos(a), .07, z - .13 * Math.sin(a)], [0, a, 0]).add(new T.SphereGeometry(.027, 16, 12), M.rubber(), [x + .25 * Math.cos(a), .027, z - .25 * Math.sin(a)]); }
  };
})();

/* ===== models/room ===== */
/* The science laboratory: counters, fume cupboard, glass cabinets, windows, shelves and light panels. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, E = LAB.engine, W = LAB.ware, one = [1, 1, 1], ZERO = [0, 0, 0];
  const wall = () => LAB.std('r-wall', { color: 0x46525f, roughness: .6, metalness: .05 }), panel = () => M.shell(0x6b7a8a), door = () => M.shell(0x74859a);
  LAB.wave = k => K.once('wave' + k, () => new T.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveIntensity: .75, roughness: .2, emissiveMap: K.canvasTex(512, 356, (g, w, h) => {
    g.fillStyle = '#04141f'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,190,230,.22)'; for (let x = 0; x <= w; x += 51) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 51) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    ['#54e0ff', '#ffc04a'].forEach((c, j) => { g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); for (let x = 0; x < w; x += 3) g.lineTo(x, h * (.36 + j * .32) + Math.sin(x * (.035 + .02 * j + k * .01)) * h * .13); g.stroke(); });
  }) }));
  /* Wall display with the three effects of a force */
  const poster = () => K.once('poster', () => new T.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveIntensity: .78, roughness: .25, emissiveMap: K.canvasTex(2048, 900, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0, '#04172b'); s.addColorStop(1, '#0a3054'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#dff3ff'; g.font = '800 96px system-ui,sans-serif'; g.fillText('What can a force do?', w / 2, 138);
    const arrow = (x, y, L, c, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.fillRect(0, -9, L - 40, 18); g.beginPath(); g.moveTo(L, 0); g.lineTo(L - 50, -30); g.lineTo(L - 50, 30); g.fill(); g.restore(); }, R = '#ff4d6d', B = '#4db4ff', ball = (x, y, a = 1) => { g.globalAlpha = a; g.fillStyle = '#ffc64a'; g.beginPath(); g.arc(x, y, 46, 0, 7); g.fill(); g.globalAlpha = 1; };
    ['Change speed', 'Change direction', 'Change shape'].forEach((t, i) => { const x = w * (i * 2 + 1) / 6; g.strokeStyle = 'rgba(110,205,255,.6)'; g.lineWidth = 5; g.strokeRect(x - 310, 205, 620, 600); g.fillStyle = '#8fe0ff'; g.font = '700 62px system-ui,sans-serif'; g.fillText(t, x, 750); });
    const x0 = w / 6, x1 = w / 2, x2 = w * 5 / 6; ball(x0 - 220, 440, .3); ball(x0 - 130, 440, .5); ball(x0 + 20, 440); arrow(x0 + 80, 440, 190, B); arrow(x0 - 240, 560, 200, R);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 6; g.setLineDash([20, 16]); g.beginPath(); g.moveTo(x1 - 260, 560); g.lineTo(x1 - 40, 560); g.quadraticCurveTo(x1 + 60, 560, x1 + 120, 450); g.lineTo(x1 + 180, 320); g.stroke(); g.setLineDash([]); ball(x1 - 240, 560, .4); ball(x1 + 20, 540); arrow(x1 + 20, 670, 90, R, -Math.PI / 2); arrow(x1 + 118, 455, 160, B, -1.1);
    g.fillStyle = '#ffc64a'; g.beginPath(); g.ellipse(x2, 470, 120, 62, 0, 0, 7); g.fill(); arrow(x2, 265, 130, R, Math.PI / 2); arrow(x2, 675, 130, R, -Math.PI / 2);
  }) }));
  LAB.room = (sim, o = {}) => {
    const y = o.y === undefined ? -.9 : o.y, X = 5.2, ZB = -4.2, ZF = 5.4, H = 3.3, g = new T.Group(), side = [0, 1, 2, 3].map(() => new K.Batch()), up = new K.Batch(), b = side[0], b1 = side[1], low = new K.Batch(), lg = new T.Group(); g.position.y = y; sim.root.add(g); g.add(lg);
    // shell of the room: [axis length, position, turn]
    const walls = [[2 * X, [0, ZB], 0], [ZF - ZB, [-X, (ZB + ZF) / 2], Math.PI / 2], [ZF - ZB, [X, (ZB + ZF) / 2], -Math.PI / 2], [2 * X, [0, ZF], Math.PI]];
    const on = (w, geo, mat, u, yy, d, ns, rx = 0) => { const [, p, a] = walls[w], c = Math.cos(a), s = Math.sin(a), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromEuler(new T.Euler(0, a, 0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(rx, 0, 0)))); side[w].add(geo, mat, [p[0] + u * c + d * s, yy, p[1] - u * s + d * c], [e.x, e.y, e.z], one, ns); };
    const win = (w, u, wd) => { // window with the evening city behind it
      on(w, K.rbox(wd + .2, 1.62, .1, .03, 1), M.shell(0x7d8b9a), u, 1.95, .02); on(w, new T.PlaneGeometry(wd, 1.42), K.once('r-sky' + wd + w, () => { const m = new T.MeshBasicMaterial({ map: K.once('citytx', LAB.city) }); m.map = m.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(wd * .1, .55); m.map.offset.set(.13 + w * .21, .16); m.color.setScalar(.95); return m; }), u, 1.95, .073, true);
      on(w, new T.PlaneGeometry(wd, 1.42), M.glass(0xcfe6ee, .06), u, 1.95, .09, true); const n = Math.round(wd / .95); for (let i = 1; i < n; i++) on(w, K.rbox(.05, 1.44, .07, .012, 1), M.shell(0x8d9aa8), u - wd / 2 + i * wd / n, 1.95, .09); on(w, K.rbox(wd + .3, .04, .18, .012, 1), M.shell(0xdfe7ee), u, 1.13, .1);
    };
    walls.forEach(([L], w) => {
      on(w, K.box(L, H, .1), wall(), 0, H / 2, -.05); on(w, K.rbox(L, .12, .06, .015, 1), M.black(), 0, .06, .03); on(w, K.box(L, .022, .02), M.cyan(1.1), 0, .135, .035, true); on(w, K.rbox(L, .2, .2, .03, 1), panel(), 0, H - .1, .1); on(w, K.box(L - .4, .03, .02), M.white(1.7), 0, H - .225, .14, true);
      const n = Math.round(L / 1.3); for (let i = 0; i < n; i++) on(w, K.rbox(L / n - .03, 2.72, .05, .02, 1), panel(), (i + .5 - n / 2) * L / n, 1.58, .012);
    });
    // counters with doors, along the back and the left wall
    const counter = (w, u0, u1) => { const L = u1 - u0, n = Math.round(L / .62), q = L / n, m = (u0 + u1) / 2; on(w, K.box(L, .1, .5), M.black(), m, .05, .29); on(w, K.box(L - .1, .014, .01), M.cyan(1.3), m, .085, .545, true); on(w, K.box(L, .74, .58), M.shell(0x4e5b69), m, .47, .3); on(w, K.rbox(L + .04, .045, .68, .012, 1), LAB.std('r-epoxy', { color: 0x1d252e, roughness: .28, metalness: .2 }), m, .868, .335); on(w, K.rbox(L, .1, .02, .006, 1), LAB.std('r-epoxy', {}), m, .94, .055);
      for (let i = 0; i < n; i++) { const u = u0 + (i + .5) * q; if (i % 3 === 1) for (let k = 0; k < 3; k++) { on(w, K.rbox(q - .016, .226, .025, .008, 1), door(), u, .235 + k * .236, .6); on(w, K.rbox(.2, .014, .02, .006, 1), M.steel(), u, .3 + k * .236, .622); } else { on(w, K.rbox(q - .016, .7, .025, .008, 1), door(), u, .472, .6); on(w, K.rbox(.014, .2, .02, .006, 1), M.steel(), u + (i % 3 ? -1 : 1) * (q / 2 - .06), .66, .622); } } };
    counter(0, -5.1, 5.1); counter(1, -2.6, 3.4);
    // glass wall cabinets
    const cab = (w, u, wd) => {
      on(w, K.box(wd, .84, .02), M.shell(0xcdd7e0), u, 1.98, .05); for (const e of [-1, 1]) on(w, K.rbox(.025, .86, .32, .008, 1), door(), u + e * wd / 2, 1.98, .2); for (const e of [1.555, 1.835, 2.115, 2.405]) on(w, K.rbox(wd, .02, .3, .006, 1), door(), u, e, .19); for (const e of [1.545, 2.385]) on(w, K.box(wd - .06, .008, .012), M.white(1.8), u, e, .33, true);
      for (const e of [-1, 1]) { on(w, new T.PlaneGeometry(wd / 2 - .02, .82), M.glass(0xcfe6ee, .09), u + e * wd / 4, 1.98, .355, true); on(w, K.rbox(.012, .16, .016, .005, 1), M.steel(), u + e * .035, 1.78, .365); on(w, K.rbox(.014, .84, .014, .004, 1), M.steel(), u + e * .012, 1.98, .355); }
      const [, p, a] = walls[w], c = Math.cos(a), s = Math.sin(a), r = K.rng(w * 7 + (u * 10 | 0)), C = [0x6b3b16, 0x1d5f8f, 0xdfe7ee, 0x6b3b16, 0x2f7d58];
      for (let k = 0; k < 3; k++) { const m = Math.floor(wd / .125); for (let i = 0; i < m; i++) { const q = u - wd / 2 + .08 + i * (wd - .12) / m, d = .17 + r() * .06, P = [p[0] + q * c + d * s, 1.566 + k * .28, p[1] - q * s + d * c], t = r(); if (t < .5) W.bottle(side[w], ...P, .9 + r() * .5, C[r() * 5 | 0], r() < .5 ? 0x1f74d6 : 0xdc143c); else if (t < .72) W.flask(side[w], ...P, 1.2, [0x2f9fe0, 0xffb347, 0x35c98f][r() * 3 | 0]); else if (t < .9) W.beaker(side[w], ...P, 1.3, r() < .5 ? 0x8a5be0 : 0xffb347); } }
    };
    cab(0, 2.35, 1.5); cab(0, 3.98, 1.5); cab(1, -1.7, 1.5); cab(1, 1.1, 1.5);
    // display wall
    if (o.plain) cab(0, .15, 1.9); else { on(0, K.rbox(2.66, 1.24, .07, .03), M.black(), .15, 1.86, .07); on(0, new T.PlaneGeometry(2.55, 1.12), poster(), .15, 1.86, .108, true); }
    // fume cupboard
    { const u = -2.45, f = (geo, mat, du, yy, d, ns) => on(0, geo, mat, u + du, yy, d, ns); f(K.box(1.56, 1.5, .03), M.shell(0x8392a0), 0, 1.66, .07); for (const e of [-1, 1]) f(K.rbox(.09, 1.5, .72, .02), panel(), e * .78, 1.64, .38); f(K.rbox(1.66, .4, .76, .03), door(), 0, 2.4, .39); f(K.box(1.2, .02, .03), M.white(2.4), 0, 2.19, .5, true); f(K.rbox(1.0, .16, .02, .01), M.black(), -.1, 2.42, .775); f(new T.PlaneGeometry(.34, .12), LAB.wave(1), -.36, 2.42, .787, true); f(K.box(.28, .02, .004), M.cyan(1.5), .1, 2.42, .787, true);
      f(new T.PlaneGeometry(1.46, .66), M.glass(0xcfe6ee, .12), 0, 1.86, .7, true); f(K.rbox(1.48, .03, .03, .008, 1), M.steel(), 0, 1.53, .705); f(K.cyl(.17, .17, 1, 32), M.metal(0xa9b4be, .35), .3, 2.95, .36); f(K.cyl(.19, .19, .05, 32), M.black(), .3, 2.63, .36);
      W.flask(b, u - .4, .892, ZB + .34, 1.9, 0x35c98f); W.beaker(b, u - .08, .892, ZB + .42, 1.6, 0xffb347); b.add(K.rbox(.2, .05, .2, .012), M.shell(), [u + .36, .917, ZB + .36]).add(K.cyl(.07, .07, .008, 40), M.black(), [u + .36, .946, ZB + .36]); W.flask(b, u + .36, .95, ZB + .36, 1.6, 0xe0405a); }
    // instruments on the counters
    const yc = .892, zc = ZB + .36; W.microscope(b, -1.0, yc, zc, -.5); W.scope(b, -.35, yc, zc - .05); W.tubes(b, .22, yc, zc); W.flask(b, .55, yc, zc + .05, 1.5, 0x2f9fe0); W.beaker(b, .72, yc, zc - .06, 1.4, 0x8a5be0); W.tap(b, 1.5, yc, zc); W.cylinder(b, 2.0, yc, zc); W.cylinder(b, 2.12, yc, zc - .08, 0xffb347); W.centrifuge(b, 2.6, yc, zc); W.tubes(b, 3.15, yc, zc); W.bottle(b, 3.6, yc, zc, 1.3); W.bottle(b, 3.74, yc, zc - .05, 1.3, 0x1d5f8f, 0xdc143c); W.scope(b, 4.3, yc, zc - .05); W.bottle(b, -3.75, yc, zc, 1.4); W.flask(b, -4.0, yc, zc, 1.7, 0xffb347); W.centrifuge(b, -4.6, yc, zc);
    W.microscope(b1, -X + .36, yc, 2.2, .3); W.tubes(b1, -X + .36, yc, 1.4); W.scope(b1, -X + .4, yc, -.2); W.flask(b1, -X + .36, yc, .5, 1.8, 0x35c98f); W.beaker(b1, -X + .4, yc, .72, 1.6);
    // windows, door, shelves
    win(2, .4, 5.6); win(3, 1.6, 3.8); on(3, K.rbox(1.2, 2.3, .08, .03), M.black(), -2.6, 1.15, .04); for (const e of [-1, 1]) { on(3, K.rbox(.55, 2.14, .06, .02), door(), -2.6 + e * .28, 1.1, .08); on(3, K.box(.02, 1.4, .012), M.cyan(1.5), -2.6 + e * .05, 1.2, .115, true); }
    for (const u of [-3.1, 3.6]) { const w = 2; for (const e of [-.55, .55]) on(w, K.rbox(.04, 2.1, .42, .01, 1), M.frame(), u + e, 1.05, .24); for (let k = 0; k < 5; k++) { on(w, K.rbox(1.1, .03, .42, .01, 1), M.shell(0xb7c2cc), u, .12 + k * .47, .24); if (k < 4) for (let j = 0; j < 4; j++) on(w, K.rbox(.22, .16 + ((j + k) % 3) * .07, .3, .014, 1), [M.shell(0x3f77ad), door(), M.shell(0xd98a2b), M.frame(0x55647a)][(j + 2 * k) % 4], u - .39 + j * .26, .135 + (.16 + ((j + k) % 3) * .07) / 2 + k * .47, .24); } }
    // gas cylinders in a rack
    [[0x2f6fae], [0x3a8f63], [0x9aa5b0]].forEach(([c], i) => { const x = -X + .24, z = -2.1 - i * .27 - .3; b1.add(K.once('r-gas', () => K.lathe([[0, 0], [.105, 0], [.11, .02], [.11, 1.15], [.08, 1.27], [.03, 1.33], [0, 1.33]], 36)), M.paint(c), [x, 0, z]).add(K.cyl(.02, .02, .09, 18), M.metal(0xd8b25a, .3), [x, 1.37, z]).add(K.rbox(.09, .035, .035, .01, 1), M.metal(0xd8b25a, .3), [x + .04, 1.4, z]).add(K.zcyl(.03, .03, .02, 24), M.steel(), [x + .1, 1.42, z]); });
    // ceiling with light panels, a service carrier above the bench
    const lamp = M.white(2.1); for (const z of [-2.6, 0, 2.6]) for (const x of [-3.2, 0, 3.2]) up.add(K.rbox(2.3, .05, .5, .015, 1), M.shell(0x8795a6), [x, H - .03, z]).add(K.box(2.16, .02, .36), lamp, [x, H - .056, z], ZERO, one, true); for (const x of [-1.6, 1.6]) up.add(K.box(.02, .012, ZF - ZB - .5), M.cyan(1), [x, H - .01, .6], ZERO, one, true);
    for (const [z, r, m] of [[-1.35, .07, M.metal(0xb9c4cd, .35)], [-1.55, .035, M.copper()], [1.45, .05, M.metal(0xb9c4cd, .35)]]) up.add(K.cyl(r, r, 2 * X, 20), m, [0, H - .22, z], [0, 0, Math.PI / 2]);
    const [w0, w1, w2, w3, wu] = [...side, up].map(q => { const o = new T.Group(); q.build(o); o.children.forEach(m => { m.castShadow = m.receiveShadow = false; }); g.add(o); return o; });
    /* A wall or the ceiling is left out while the camera is outside it, so that it never blocks the view. */
    sim.cull = p => { w0.visible = p.z > ZB + .7; w1.visible = p.x > -X + .7; w2.visible = p.x < X - .5; w3.visible = p.z < ZF - .3; wu.visible = p.y < H + y - .4; }; W.stool(low, -1.75, -1.15); W.stool(low, 1.8, -1.0); low.build(lg);
    const ce = K.mesh(new T.PlaneGeometry(2 * X, ZF - ZB).rotateX(Math.PI / 2), LAB.std('r-ceil', { color: 0x55616e, roughness: .8, emissive: 0x55616e, emissiveIntensity: .12 }), [0, H, (ZF + ZB) / 2], null, false); ce.receiveShadow = false; g.add(ce);
    const f = K.mesh(new T.PlaneGeometry(2 * X, ZF - ZB).rotateX(-Math.PI / 2), LAB.std('r-floor', { roughness: .3, metalness: .1, envMapIntensity: .8, map: K.once('r-tiles', () => K.canvasTex(1024, 1024, (c, w) => { const r = K.rng(4); c.fillStyle = '#222b35'; c.fillRect(0, 0, w, w); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 62 + r() * 9 | 0; c.fillStyle = `rgb(${v - 14},${v},${v + 11})`; c.fillRect(i * 256 + 3, j * 256 + 3, 250, 250); } K.noise(c, w, w, 26000, 9, .1); }, { repeat: [4.6, 4.2] })) }), [0, 0, (ZF + ZB) / 2], null, false); g.add(f);
    return { g, hide: [f, lg] };
  };
  /* Laboratory island bench. Its polished top is at y = 0. */
  LAB.island = (sim, L, D, o = {}) => {
    const g = new T.Group(), b = new K.Batch(), h = .9; sim.root.add(g); const n = Math.round(L / .6), q = (L - .16) / n;
    b.add(K.rbox(L, .045, D, .014), LAB.std('r-epoxy', { color: 0x1d252e, roughness: .28, metalness: .2 }), [0, -.0285, 0]).add(K.box(L - .06, .012, .006), M.cyan(1.8), [0, -.058, D / 2 - .035], ZERO, one, true).add(K.box(L - .06, .012, .006), M.cyan(1.8), [0, -.058, -D / 2 + .035], ZERO, one, true).add(K.box(L - .14, .74, D - .16), M.shell(0x56636f), [0, -.425, 0]).add(K.box(L - .3, .1, D - .3), M.black(), [0, -.85, 0]);
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const x = (i + .5 - n / 2) * q; for (let k = 0; k < 3; k++) b.add(K.rbox(q - .014, .228, .02, .007, 1), door(), [x, -.19 - k * .238, s * (D / 2 - .075)]).add(K.rbox(.18, .013, .018, .005, 1), M.steel(), [x, -.125 - k * .238, s * (D / 2 - .058)]); }
    b.build(g);
    const top = K.mesh(new T.PlaneGeometry(L - .026, D - .026).rotateX(-Math.PI / 2), E.polished(new T.MeshStandardMaterial({ color: 0x252e39, roughness: .3, metalness: .2, envMapIntensity: .45 }), .42), [0, -.0048, 0], null, false); g.add(top);
    const r = LAB.room(sim, { y: -h, ...o }); sim.mirror = { y: -.005, hide: [g, ...r.hide] }; return g;
  };
})();

/* ===== models/rigs ===== */
/* Shared apparatus: arrows, motion paths, air jets, soft bodies, the air table and the hover puck. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, one = [1, 1, 1], ZERO = [0, 0, 0], AX = new T.Vector3(1, 0, 0), D = new T.Vector3();
  K.FORCE = 0xff2f55; K.SPEED = 0x2b95ff;
  /* Arrow for any direction. put(point, direction, length) */
  K.vec = (color, r) => { const g = new T.Group(), a = K.arrow(color, r), m = a.children[0].material; m.color.multiplyScalar(.3); m.emissiveIntensity = .78; g.add(a); g.put = (p, d, len) => { g.visible = len > 1e-4; if (!g.visible) return; g.position.set(...p); D.set(...d).normalize(); g.quaternion.setFromUnitVectors(AX, D); a.setLen(len); }; return g; };
  /* Motion in one line made of parts with constant acceleration: parts = [[duration, acceleration], ...] */
  K.motion = (x0, v0, parts) => {
    const q = []; let x = x0, v = v0, t = 0; for (const [d, a] of parts) { q.push({ t, d, a, x, v }); x += v * d + a * d * d / 2; v += a * d; t += d; }
    return { T: t, end: { x, v }, parts: q, at(u) { u = K.clamp(u, 0, t); let i = q.length - 1; while (i > 0 && u < q[i].t) i--; const p = q[i], w = u - p.t; return { x: p.x + p.v * w + p.a * w * w / 2, v: p.v + p.a * w, i }; } };
  };
  /* Air streaks that move along +x from x = 0 to x = len */
  LAB.jet = (n, len, spread, r = .0016, seed = 3) => {
    const g = new T.Group(), rnd = K.rng(seed), mt = new T.MeshBasicMaterial({ color: 0x9fe6ff, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending }), geo = K.once('jetg', () => new T.CylinderGeometry(1, .3, 1, 6).rotateZ(Math.PI / 2)), it = [];
    for (let i = 0; i < n; i++) { const m = K.mesh(geo, mt, null, null, false); m.receiveShadow = false; g.add(m); it.push({ m, y: spread[0] * (rnd() - .5), z: spread[1] * (rnd() - .5), o: rnd(), k: .8 + rnd() * .5 }); }
    g.set = (t, on, speed = 1.2) => { g.visible = on; if (on) for (const q of it) { const u = (q.o + t * speed * q.k / len) % 1, w = Math.sin(Math.PI * u); q.m.position.set(u * len, q.y * (1 + u * .5), q.z * (1 + u * .1)); q.m.scale.set(Math.max(.001, len * .16 * w), r * w + 1e-5, r * w + 1e-5); } }; return g;
  };
  /* Soft ball. shape(top height, bottom height, top squareness, bottom squareness): the width follows from constant volume. */
  const I = n => { let s = 0; for (let i = 0; i < 48; i++) s += Math.pow(1 - Math.pow((i + .5) / 48, n), 2 / n); return s / 48; }, I2 = I(2);
  LAB.softBall = (r, mat, keep = 1) => {
    const g = new T.SphereGeometry(1, 56, 40), p = g.attributes.position, nr = g.attributes.normal, B = Float32Array.from(p.array), m = K.mesh(g, mat); m.frustumCulled = false; const sp = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e); let last = '';
    m.shape = (ht, hb, nt = 2, nb = 2) => {
      const key = [ht, hb, nt, nb].map(v => v.toFixed(6)).join(); const b0 = r * Math.sqrt(2 * r * I2 / (ht * I(nt) + hb * I(nb))), b = m.width = r + (b0 - r) * keep; if (key === last) return; last = key;
      for (let i = 0; i < p.count; i++) { const x = B[3 * i], y = B[3 * i + 1], z = B[3 * i + 2], c = Math.hypot(x, z), up = y >= 0, n = up ? nt : nb, H = up ? ht : hb, q = Math.pow(c, 2 / n), Y = sp(y, 2 / n), cx = c > 1e-6 ? x / c : 0, cz = c > 1e-6 ? z / c : 0; p.setXYZ(i, b * q * cx, H * Y, b * q * cz); const a = Math.pow(q, n - 1) / b, d = sp(Y, n - 1) / H, l = Math.hypot(a, d) || 1; nr.setXYZ(i, a / l * cx, d / l, a / l * cz); }
      p.needsUpdate = nr.needsUpdate = true;
    }; m.shape(r, r); return m;
  };
  /* Air table: a flat top with many small holes. A puck floats on the air, so friction is almost zero. Surface at y = LAB.AIR. */
  LAB.AIR = .1;
  LAB.airTable = (root, b, hx, hz, dark) => {
    const Y = LAB.AIR, L = 2 * hx + .1, W = 2 * hz + .1; b.add(K.rbox(L, .05, W, .018), M.shell(0xdbe4eb), [0, Y - .034, 0]).add(K.box(L - .08, .007, .004), M.cyan(1.8), [0, Y - .036, W / 2 + .0005], ZERO, one, true).add(K.rbox(L - .16, .03, W - .14, .01), M.black(), [0, .035, 0]);
    for (const s of [-1, 1]) { for (const e of [-1, 1]) b.add(K.cyl(.028, .034, .03, 28), M.black(), [s * (hx - .1), .015, e * (hz - .08)]).add(K.cyl(.02, .02, .03, 24), M.steel(), [s * (hx - .1), .04, e * (hz - .08)]); b.add(K.rbox(L, .028, .03, .01), M.rubber(), [0, Y + .004, s * (hz + .032)]).add(K.rbox(.03, .028, W - .05, .01), M.rubber(), [s * (hx + .032), Y + .004, 0]); }
    const tx = K.canvasTex(2048, Math.round(2048 * hz / hx), (c, w, h) => { c.fillStyle = dark ? '#142130' : '#2f4254'; c.fillRect(0, 0, w, h); const q = w / 62; c.fillStyle = dark ? 'rgba(120,205,255,.34)' : 'rgba(190,220,240,.38)'; for (let y = q / 2; y < h; y += q) for (let x = q / 2; x < w; x += q) { c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); } c.strokeStyle = dark ? 'rgba(110,200,255,.35)' : 'rgba(150,200,235,.22)'; c.lineWidth = 3; for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(i * w / 12, 0); c.lineTo(i * w / 12, h); c.stroke(); } for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(0, i * h / 8); c.lineTo(w, i * h / 8); c.stroke(); } });
    root.add(K.mesh(new T.PlaneGeometry(2 * hx, 2 * hz).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: tx, roughness: .32, metalness: .12, envMapIntensity: .7 }), [0, Y - .0075, 0], null, false));
  };
  LAB.puck = (r = .04, col = 0xff9d1e) => { const g = new T.Group(), b = new K.Batch(); b.add(K.lathe([[0, 0], [r * .94, 0], [r, .003], [r, .014], [r * .92, .018], [0, .018]], 56), M.shell(0xe6edf2)).add(new T.TorusGeometry(r * 1.0, .0026, 8, 56), M.black(), [0, .008, 0], [Math.PI / 2, 0, 0]).add(K.cyl(r * .72, r * .72, .004, 48), M.paint(col), [0, .019, 0]).add(new T.TorusGeometry(r * .5, .0018, 8, 48), M.cyan(2), [0, .0215, 0], [Math.PI / 2, 0, 0], one, true).add(K.cyl(r * .2, r * .24, .014, 28), M.steel(), [0, .027, 0]); return b.build(g); };
  /* Flat band on a surface, used to mark where a force acts */
  LAB.zone = (geo, color, op) => { const m = K.mesh(geo, new T.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide }), null, null, false); m.receiveShadow = false; return m; };
  /* Marks left at equal times, like a multi-flash photograph */
  LAB.dots = (root, n, r, col, op = 1) => { const m = new T.InstancedMesh(new T.RingGeometry(r * .55, r, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false }), n), o = new T.Object3D(); m.frustumCulled = false; root.add(m); m.put = list => { const c = Math.min(n, list.length); for (let i = 0; i < c; i++) { o.position.set(...list[i]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.count = c; m.instanceMatrix.needsUpdate = true; }; m.count = 0; return m; };
  /* Panel display on a stand */
  LAB.monitor = (root, b, w, h, x, y, z, px = 768) => { const s = K.screen(w, h, px); s.position.set(x, y, z); root.add(s); b.add(K.rbox(w + .024, h + .024, .016, .008), M.black(), [x, y, z - .0095]); if (y - h / 2 > .03) b.add(K.cyl(.007, .007, y - h / 2, 16), M.steel(), [x, (y - h / 2) / 2, z - .014]).add(K.cyl(.05, .056, .012, 40), M.black(), [x, .006, z - .014]); return s; };
})();

/* ===== tabs/1-three-effects ===== */
/* Tab 1: three small stations on one bench. A ram pushes a trolley, an air jet bends the path of a ball, a gripper squeezes a foam ball. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, CX = { speed: -.76, dir: 0, shape: .76 }, m = .5, S1 = .14, S2 = .18, BR = .02, BM = .0027, V0 = .35, ZH = .08, R = .07, one = [1, 1, 1], ZERO = [0, 0, 0];
  const WORD = ['', 'gentle', 'medium', 'strong'], RAM = [0, .1, .2, .3], JET = [0, 1.5, 3, 4.5], GRIP = [0, 4, 8, 12], squash = f => .75 * f / (f + 12);
  LAB.tabs.push({
    nav: 'Three effects', title: 'What can a force do?', startLabel: 'Apply force',
    explain: 'A force can change the speed of an object, the direction in which it moves, or its shape. Try all three on the bench.',
    params: [
      { key: 'e', type: 'choice', label: 'Effect to test', def: 'speed', physical: true, options: [{ v: 'speed', label: 'Speed' }, { v: 'dir', label: 'Direction' }, { v: 'shape', label: 'Shape' }] },
      { key: 'F', type: 'range', label: 'Size of the force', min: 1, max: 3, step: 1, def: 2, physical: true, fmt: v => WORD[v] }
    ],
    reads: [{ k: 'f', label: 'Force', c: 'amber' }, { k: 'by', label: 'Applied by' }, { k: 'a', label: 'Before' }, { k: 'b', label: 'Now', c: 'cyan' }],
    steps: ['Choose an effect. Its station lights up on the bench.', 'Press Apply force and compare Before with Now.', 'Change the size of the force and run it again.', 'Decide which of the three effects you saw.'],
    remember: ['A force can change the speed, the direction of motion or the shape of an object.', 'A larger force on the same object makes a larger change.', 'One force can cause more than one of these effects.'],
    auto: [{ set: { e: 'speed', F: 2 }, say: 'The ram pushes the trolley: its speed changes.' }, { set: { e: 'dir', F: 2 }, say: 'The air jet pushes sideways: the ball changes direction.' }, { set: { e: 'shape', F: 3 }, say: 'The gripper squeezes the foam: its shape changes.' }],
    note: 'Simplified: constant pushes, and no friction on the trolley.',
    build() {
      const { scene, root } = LAB.engine.stage(3), s0 = { root }, b = new K.Batch(), g = new T.Group(); LAB.island(s0, 2.6, 1.0); root.add(g);
      const rings = {}; for (const k in CX) { b.add(K.rbox(.68, .03, .66, .014), M.shell(0xcfd9e1), [CX[k], .015, 0]).add(K.rbox(.64, .006, .62, .003, 1), M.frame(0x33404f), [CX[k], .031, 0]); const mt = new T.MeshStandardMaterial({ color: 0, emissive: 0x46cfff, emissiveIntensity: 1 }); rings[k] = mt; for (const z of [-.331, .331]) g.add(K.mesh(K.box(.6, .008, .004), mt, [CX[k], .015, z], null, false)); }
      // station 1: ram, rails, trolley, buffer
      const c1 = CX.speed, Y1 = .034; for (const z of [-.045, .045]) b.add(K.rbox(.62, .012, .012, .003, 1), M.steel(), [c1, Y1 + .008, z]); for (let i = 0; i < 13; i++) b.add(K.rbox(.02, .006, .13, .002, 1), M.black(), [c1 - .29 + i * .048, Y1 + .001, 0]);
      b.add(K.rbox(.09, .07, .11, .012), M.shell(), [c1 - .275, .07, 0]).add(K.cyl(.026, .026, .1, 36), M.shell(0xe4e9ee), [c1 - .265, .115, 0], [0, 0, Math.PI / 2]).add(K.cyl(.029, .029, .014, 36), M.paint(0xff9d1e), [c1 - .218, .115, 0], [0, 0, Math.PI / 2]).add(K.rbox(.03, .09, .12, .01), M.shell(), [c1 + .3, .08, 0]).add(K.rbox(.018, .05, .08, .006), M.rubber(), [c1 + .279, .1, 0]);
      const rod = K.mesh(K.cyl(.008, .008, 1, 20), M.chrome(), null, [0, 0, Math.PI / 2]), pad = K.mesh(K.xlathe([[0, -.012], [.012, -.012], [.026, -.004], [.026, 0], [0, 0]], 32), M.rubber()); g.add(rod, pad);
      const car = new T.Group(), cb = new K.Batch(), wh = []; cb.add(K.rbox(.13, .024, .085, .008), M.frame(0x27313d), [0, .032, 0]).add(K.rbox(.12, .05, .078, .012), M.shell(0xe6edf2), [0, .068, 0]).add(K.rbox(.122, .012, .08, .004), M.paint(0x1f74d6), [0, .062, 0]).add(K.cyl(.02, .02, .03, 32), M.metal(0xd8b25a, .28), [0, .107, 0]).add(K.box(.09, .004, .002), M.cyan(1.8), [0, .08, .0395], ZERO, one, true).build(car);
      for (const x of [-.042, .042]) for (const z of [-.045, .045]) { const w = new T.Group(); w.add(K.mesh(K.zcyl(.015, .015, .012, 28), M.black()), K.mesh(K.zcyl(.009, .009, .0135, 20), M.steel()), K.mesh(K.box(.022, .003, .0142), M.gold())); w.position.set(x, .015, z); car.add(w); wh.push(w); } g.add(car);
      // station 2: launcher, ball, air nozzles
      const Y2 = .034, tray = K.mesh(new T.PlaneGeometry(.6, .5).rotateX(-Math.PI / 2), M.satin(0x20506b), [0, Y2 + .001, 0], null, false); g.add(tray); for (const z of [-.262, .262]) b.add(K.rbox(.62, .03, .02, .008), M.rubber(), [0, Y2 + .012, z]); b.add(K.rbox(.02, .03, .52, .008), M.rubber(), [.31, Y2 + .012, 0]);
      const zn = LAB.zone(new T.PlaneGeometry(2 * ZH, .5).rotateX(-Math.PI / 2), 0xff5a78, .2); zn.position.set(0, Y2 + .003, 0); g.add(zn);
      b.add(K.rbox(.2, .06, .05, .014), M.shell(), [0, Y2 + .03, .225]).add(K.rbox(.17, .02, .02, .006), M.paint(0xff9d1e), [0, Y2 + .066, .225]).add(K.tube([[.09, Y2 + .03, .23], [.17, Y2 + .035, .25], [.2, Y2 + .01, .31], [.16, .005, .4]], .008, 40, 10), M.black()); for (let i = 0; i < 5; i++) b.add(K.zlathe([[0, 0], [.008, 0], [.0055, .02], [0, .02]], 16), M.steel(), [-.064 + i * .032, Y2 + BR, .199], [Math.PI, 0, 0]);
      b.add(K.cyl(.024, .024, .07, 28), M.shell(), [-.3, Y2 + .024, .05], [0, 0, Math.PI / 2]).add(K.cyl(.027, .027, .012, 28), M.cyan(1.2), [-.262, Y2 + .024, .05], [0, 0, Math.PI / 2], one, true);
      const ball = K.mesh(new T.SphereGeometry(BR, 40, 28), new T.MeshPhysicalMaterial({ map: K.canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#ff9a1f'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) c.fillRect(i * w / 3 + 10, 0, 14, h); }), roughness: .4, clearcoat: .4 })); g.add(ball); const jet = LAB.jet(16, .34, [.02, .15], .0016); jet.position.set(0, Y2 + BR, .19); jet.rotation.y = Math.PI / 2; g.add(jet); const dots = LAB.dots(g, 30, .007, 0x7fe0ff, .9);
      // station 3: gripper and foam ball
      const c3 = CX.shape, Y3 = .034, HC = Y3 + .05 + R; b.add(K.cyl(.022, .03, .05, 32), M.black(), [c3, Y3 + .02, 0]).add(K.lathe([[.012, .03], [.032, .044], [.036, .05], [.03, .048], [.01, .036]], 36), M.steel(), [c3, Y3, 0]).add(K.rbox(.56, .03, .05, .01), M.steel(), [c3, Y3 + .012, -.13]).add(K.rbox(.12, .06, .08, .015), M.shell(), [c3, Y3 + .03, -.13]);
      const jaw = [-1, 1].map(q => { const o = new T.Group(), jb = new K.Batch(); jb.add(K.rbox(.014, .11, .11, .006), M.rubber(), [q * .007, HC, 0]).add(K.rbox(.018, .125, .125, .008), M.shell(), [q * .022, HC, 0]).add(K.cyl(.011, .011, .06, 20), M.chrome(), [q * .06, HC, 0], [0, 0, Math.PI / 2]).add(K.rbox(.06, .16, .06, .014), M.shell(0xe4e9ee), [q * .11, Y3 + .09, -.02]).add(K.rbox(.05, .05, .16, .012), M.black(), [q * .11, Y3 + .04, -.075]).add(K.cyl(.02, .02, .07, 28), M.paint(0xff9d1e), [q * .1, HC, 0], [0, 0, Math.PI / 2]).build(o); g.add(o); return o; });
      const fb = new T.Group(), foam = LAB.softBall(R, new T.MeshStandardMaterial({ color: 0xffc53a, roughness: .95, bumpMap: K.once('foamtx', () => K.canvasTex(512, 512, (c, w) => { c.fillStyle = '#999'; c.fillRect(0, 0, w, w); const r = K.rng(2); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(20,20,20,${.3 + r() * .5})`; c.beginPath(); c.arc(r() * w, r() * w, 1.5 + r() * 4, 0, 7); c.fill(); } }, { data: true })), bumpScale: .003 }), .55); fb.rotation.z = Math.PI / 2; fb.add(foam); g.add(fb); b.build(g);
      const fA = K.vec(K.FORCE, .012), fB = K.vec(K.FORCE, .012), vA = K.vec(K.SPEED, .011); root.add(fA, fB, vA);
      const s = LAB.timed({
        scene, root, mirror: s0.mirror, cull: s0.cull, cam: { target: [0, .19, .02], dir: [.03, .34, 1], w: 2.3, h: 1.0, wNarrow: 2.25, min: .3, max: 1.45, floor: .05 }, tmax: 4, rate: () => s.P.e === 'shape' ? 1 : .55, rot: new T.Quaternion(), px: null,
        F: () => ({ speed: RAM, dir: JET, shape: GRIP })[s.P.e][s.P.F],
        ram() { const a = RAM[s.P.F] / m, t = Math.sqrt(2 * S1 / a), v = a * t; return K.motion(0, 0, [[.4, 0], [t, a], [S2 / v, 0], [.08 / v, -v * v / .08]]); },
        roll(t) { const a = JET[s.P.F] / 1000 / (5 / 3 * BM), t0 = .3, t1 = t0 + (.25 - ZH) / V0, tz = 2 * ZH / V0, u = K.clamp(t - t1, 0, tz), w = Math.max(0, t - t1 - tz); return { x: -.25 + V0 * Math.max(0, t - t0), z: .05 - a * u * u / 2 - a * tz * w, vz: -a * u, vx: t > t0 ? V0 : 0, on: t > t1 && t < t1 + tz }; },
        reset() { s.tr = s.ram(); if (s.P.e === 'speed') s.tmax = s.tr.T; else if (s.P.e === 'dir') { let t = 0; while (t < 4) { const q = s.roll(t); if (q.x > .278 || q.z < -.23) break; t += .005; } s.tmax = t; } else s.tmax = 4.4; s.restart(); s.rot.identity(); s.px = null; },
        sync() {
          const e = s.P.e, t = s.t, idle = k => e !== k; for (const k in rings) rings[k].emissiveIntensity = k === e ? 2.2 : .25;
          s.k1 = idle('speed') ? { x: 0, v: 0, i: 0 } : s.tr.at(t); const x = c1 - .12 + s.k1.x; car.position.set(x, Y1 + .014, 0); wh.forEach(w => { w.rotation.z = -s.k1.x / .015; }); const tip = c1 - .185 + Math.min(s.k1.x, S1), bk = c1 - .22; pad.position.set(tip, .115, 0); rod.position.set((tip + bk) / 2, .115, 0); rod.scale.y = Math.max(.001, tip - bk);
          const r = s.k2 = idle('dir') ? { x: -.25, z: .05, vx: 0, vz: 0 } : s.roll(t); if (s.px) { const dx = r.x - s.px[0], dz = r.z - s.px[1], d = Math.hypot(dx, dz); if (d > 1e-7) s.rot.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(dz / d, 0, -dx / d), d / BR)); } s.px = [r.x, r.z]; ball.quaternion.copy(s.rot); ball.position.set(r.x, Y2 + BR + .002, r.z); jet.set(t, !!r.on, .5 + s.P.F * .25); zn.material.opacity = r.on ? .34 : .14;
          const L = []; if (!idle('dir')) for (let q = .3; q <= t; q += .09) { const w = s.roll(q); L.push([w.x, Y2 + .005, w.z]); } dots.put(L);
          const f = s.k3 = idle('shape') ? 0 : GRIP[s.P.F] * (t < .5 ? 0 : t < 1.5 ? K.smooth(t - .5) : t < 3 ? 1 : 1 - K.smooth((t - 3) / .9)), q = squash(f), n = 2 + 5 * q; foam.shape(R * (1 - q), R * (1 - q), n, n); fb.position.set(c3, HC, 0); const gap = idle('shape') ? .03 : t < .5 ? .03 * (1 - K.smooth(t / .5)) : t > 3.9 ? .03 * K.smooth((t - 3.9) / .5) : 0; jaw.forEach((o, i) => { o.position.x = c3 + (i ? 1 : -1) * (R * (1 - q) + gap); });
          fA.visible = fB.visible = vA.visible = false;
          if (e === 'speed') { if (s.k1.i === 1) fA.put([x - .02, .2, 0], [1, 0, 0], .1 + .5 * s.F()); if (s.k1.v > .01 && !s.done) vA.put([x, .275, 0], [1, 0, 0], s.k1.v * .6); }
          if (e === 'dir') { if (r.on) fA.put([r.x, Y2 + .07, r.z + .005], [0, 0, -1], .09 + s.F() * .025); if (r.vx && !s.done) vA.put([r.x, Y2 + .09, r.z], [r.vx, 0, r.vz], Math.hypot(r.vx, r.vz) * .45); }
          if (e === 'shape' && f > .2) { const w = R * (1 - q) + .15, l = .05 + f * .007; fA.put([c3 - w - l, HC + .1, 0], [1, 0, 0], l); fB.put([c3 + w + l, HC + .1, 0], [-1, 0, 0], l); }
        },
        clock: () => !s.t ? 'ready' : s.done ? 'finished' : s.on() ? 'force acting' : s.t < .5 ? 'before the force' : 'after the force',
        on: () => s.P.e === 'speed' ? s.k1.i === 1 : s.P.e === 'dir' ? !!s.k2.on : s.k3 > .05,
        read() {
          const e = s.P.e, on = s.on(); let r, v; const by = { speed: 'the ram', dir: 'the air jet', shape: 'the two jaws' }[e];
          if (e === 'speed') { const v1 = s.k1.i === 3 ? s.tr.parts[2].v : s.k1.v; r = { a: 'at rest', b: F(v1, 2) + ' m/s' }; v = ['Effect: change in speed', v1 > .01 ? 'The push acts along the track. The trolley started from rest and gained speed.' : 'The trolley is at rest. Apply the force and watch its speed.']; }
          else if (e === 'dir') { const an = Math.atan2(-s.k2.vz, V0) * 180 / Math.PI; r = { a: 'straight ahead', b: an > .5 ? 'turned by ' + F(an, 0) + '°' : 'straight ahead' }; v = ['Effect: change in direction', an > .5 ? 'The push acts sideways, so the path bends away from the nozzles.' : 'The ball rolls straight until a force pushes it sideways.']; }
          else { r = { a: F(200 * R, 1) + ' cm wide', b: F(200 * R * (1 - squash(s.k3)), 1) + ' cm wide' }; v = ['Effect: change in shape', s.done ? 'When the squeeze ends, the foam springs back.' : s.k3 > .05 ? 'The jaws push from both sides, so the foam gets narrower and bulges out.' : 'The foam ball is round. Two pushes from opposite sides will squeeze it.']; }
          return { r: { f: on ? (e === 'dir' ? F(s.F(), 1) + ' mN' : e === 'shape' ? F(s.k3, 1) + ' N each side' : F(s.F(), 1) + ' N') : '0 N', by, ...r }, verdict: ['equation', ...v] };
        }
      });
      const act = k => s.P.e === k; s.labels = [{ text: 'Speed', at: v => v.set(CX.speed - .02, .035, .33), lift: -34, pr: 4 }, { text: 'Direction', at: v => v.set(0, .035, .33), lift: -34, pr: 4 }, { text: 'Shape', at: v => v.set(CX.shape, .035, .33), lift: -34, pr: 4 },
        { cls: 'amber', text: () => s.on() ? 'Force' : '', at: v => act('speed') ? v.set(car.position.x - .085, .175, 0) : act('dir') ? v.set(s.k2.x, .1, s.k2.z - .1) : v.set(CX.shape - .23, HC + .11, 0), pr: 6, lift: 8 }, { cls: 'cyan', text: () => vA.visible ? 'Velocity' : '', at: v => act('speed') ? v.set(car.position.x + s.k1.v * .5, .285, 0) : v.set(s.k2.x + s.k2.vx * .42, .13, s.k2.z + s.k2.vz * .42), pr: 5, lift: 10 },
        { text: () => act('speed') && !s.t ? 'Trolley' : '', at: v => v.set(car.position.x, .17, 0) }, { text: () => act('dir') && !s.t ? 'Air nozzles' : '', at: v => v.set(0, .11, .225) }, { text: () => act('shape') ? 'Foam ball' : '', at: v => v.set(CX.shape, HC + R, 0), pr: 2, lift: 16 }];
      return s;
    }
  });
})();

/* ===== tabs/2-change-in-speed ===== */
/* Tab 2: a glider on an air track. Its fan pushes only between two light gates, along the line of motion. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, m = .32, XA = -.45, XB = .45, X0 = -.84, XE = .85, LN = .05, YT = .15, one = [1, 1, 1], ZERO = [0, 0, 0];
  const rows = [];
  LAB.tabs.push({
    nav: 'Change in speed', title: 'Force along the motion', startLabel: 'Launch', hold: 3.2,
    explain: 'When a force acts along the line of motion, it changes the speed. A forward force speeds the glider up. A backward force slows it down.',
    params: [
      { key: 'd', type: 'choice', label: 'The fan pushes the glider', def: 1, physical: true, options: [{ v: 1, label: 'Forwards' }, { v: 0, label: 'Fan off' }, { v: -1, label: 'Backwards' }] },
      { key: 'F', type: 'range', label: 'Size of the force', min: .01, max: .12, step: .01, dec: 2, unit: 'N', def: .06, physical: true },
      { key: 'v', type: 'range', label: 'Launch speed', min: .3, max: .8, step: .1, dec: 1, unit: 'm/s', def: .5, physical: true }
    ],
    reads: [{ k: 'f', label: 'Force from the fan', c: 'amber' }, { k: 'v', label: 'Speed now', c: 'cyan' }, { k: 'a', label: 'Entering the force zone' }, { k: 'b', label: 'Leaving the force zone' }], table: true, tableTitle: 'Your trials',
    steps: ['Launch with the fan off. Compare the speeds at the two gates.', 'Choose Forwards and launch again.', 'Choose Backwards. The glider slows down between the gates.', 'Use a large backward force and a low launch speed. The glider stops and turns back.'],
    remember: ['A force in the direction of motion increases the speed.', 'A force against the motion decreases the speed. It can even stop an object and send it back.', 'With no force along the track, the speed stays the same.'],
    auto: [{ set: { d: 0, F: .06, v: .5 }, say: 'Fan off: the speed stays the same.' }, { set: { d: 1, F: .08, v: .5 }, say: 'A forward force: the glider speeds up.' }, { set: { d: -1, F: .03, v: .5 }, say: 'A backward force: the glider slows down.' }, { set: { d: -1, F: .1, v: .5 }, say: 'A larger backward force stops it and sends it back.' }],
    note: 'Simplified: no friction or air resistance on the air track.',
    build() {
      const { scene, root } = LAB.engine.stage(2.8), s0 = { root }, b = new K.Batch(), g = new T.Group(); LAB.island(s0, 2.5, .95, { plain: true }); root.add(g);
      // track
      const tri = K.extrude([[-.052, .06], [.052, .06], [.004, YT - .004], [-.004, YT - .004]], 1.98, .002); tri.rotateY(Math.PI / 2); b.add(tri, M.metal(0xc6d0d8, .3)).add(K.rbox(1.98, .03, .07, .008), M.shell(0x8d9aa8), [0, .05, 0]).add(K.box(1.9, .004, .003), M.cyan(1.6), [0, .05, .0355], ZERO, one, true);
      const an = Math.atan2(YT - .064, .048), hole = K.once('tr-h', () => new T.CircleGeometry(.0022, 10)); for (let i = 0; i < 74; i++) for (const e of [.3, .68]) { const z = .052 - .048 * e, y = .06 + (YT - .064) * e; b.add(hole, M.black(), [-.92 + i * .0252, y + .0024 * Math.cos(an), z + .0024 * Math.sin(an)], [-(Math.PI / 2 - an), 0, 0], one, true); }
      for (const x of [-.7, .7]) b.add(K.rbox(.05, .035, .2, .01), M.black(), [x, .024, 0]).add(K.cyl(.014, .014, .02, 20), M.steel(), [x, .008, .08]).add(K.cyl(.014, .014, .02, 20), M.steel(), [x, .008, -.08]);
      b.add(K.rbox(.05, .14, .13, .012), M.shell(), [1.0, .08, 0]).add(K.rbox(.05, .14, .13, .012), M.shell(), [-1.0, .08, 0]).add(K.rbox(.05, .035, .09, .01), M.paint(0xff9d1e), [-1.0, .165, 0]).add(K.rbox(.014, .03, .05, .005), M.rubber(), [.968, .165, 0]).add(K.rbox(.05, .035, .06, .008), M.shell(), [1.0, .165, 0]).add(K.rbox(.2, .12, .16, .02), M.shell(0x8d9aa8), [1.02, .06, -.3]).add(K.tube([[1.02, .1, -.22], [1.03, .12, -.14], [1.02, .1, -.06]], .018, 30, 14), M.black());
      const plunger = K.mesh(K.cyl(.007, .007, .09, 18), M.chrome(), null, [0, 0, Math.PI / 2]), pt = K.mesh(K.rbox(.008, .034, .05, .003), M.rubber()); g.add(plunger, pt);
      // light gates with speed displays
      const gate = [XA, XB].map((x, i) => { b.add(K.rbox(.05, .02, .24, .008), M.black(), [x, .012, 0]); for (const z of [-.095, .095]) b.add(K.rbox(.026, .3, .022, .007), M.shell(), [x, .165, z]).add(K.cyl(.005, .005, .006, 16), M.glow(0xff3355, 2), [x, YT + .115, z * .87], [Math.PI / 2, 0, 0], one, true); b.add(K.rbox(.026, .024, .212, .007), M.shell(), [x, .324, 0]); const beam = K.mesh(K.cyl(.0011, .0011, .17, 8), M.glow(0xff3355, 2.4), [x, YT + .115, 0], [Math.PI / 2, 0, 0], false); g.add(beam); const sc = K.screen(.17, .085, 384); sc.position.set(x, .062, .2); sc.rotation.x = -.35; g.add(sc); b.add(K.rbox(.186, .1, .02, .006), M.black(), [x, .058, .1885], [-.35, 0, 0]).add(K.rbox(.1, .012, .08, .004), M.shell(0x8d9aa8), [x, .007, .17]); return sc; });
      const zn = LAB.zone(new T.PlaneGeometry(XB - XA, .3).rotateX(-Math.PI / 2), 0xff5a78, .16); zn.position.y = .002; g.add(zn);
      // glider with ducted fan
      const gl = new T.Group(), gb = new K.Batch(), sad = K.extrude([[-.066, .058], [-.058, .058], [0, YT + .008], [.058, .058], [.066, .058], [.012, YT + .022], [-.012, YT + .022]], .16, .0015); sad.rotateY(Math.PI / 2); gb.add(sad, M.paint(0x1f74d6)).add(K.rbox(.1, .014, .04, .005), M.black(), [0, YT + .024, 0]).add(K.rbox(.036, .035, .02, .006), M.shell(), [0, YT + .044, 0]).add(K.rbox(.008, .06, .002, .001, 1), M.white(.6), [0, YT + .104, .046]).add(K.rbox(.004, .05, .046, .001, 1), M.black(), [0, YT + .08, .024]); for (const e of [-1, 1]) gb.add(K.rbox(.026, .02, .03, .006), M.metal(0xd8b25a, .3), [e * .06, YT + .02, 0]); gb.build(gl); g.add(gl);
      const fan = new T.Group(), fb = new K.Batch(); fb.add(K.xlathe([[.046, -.02], [.052, -.022], [.056, -.012], [.054, .018], [.05, .022], [.046, .018], [.046, -.02]], 56), M.shell(0xe6edf2)).add(new T.TorusGeometry(.0535, .002, 8, 60), M.cyan(1.7), [.0, 0, 0], [0, Math.PI / 2, 0], one, true).add(K.xlathe([[0, -.018], [.011, -.016], [.012, .008], [0, .024]], 28), M.paint(0xff9d1e)); for (let i = 0; i < 3; i++) { const a = i * K.TAU / 3 + Math.PI / 2; fb.add(K.box(.004, .04, .005), M.steel(), [-.013, .03 * Math.sin(a), .03 * Math.cos(a)], [Math.PI / 2 - a, 0, 0]); } fb.build(fan);
      const rot = new T.Group(); for (let i = 0; i < 7; i++) { const a = i * K.TAU / 7, q = K.mesh(K.once('fan-b', () => { const e = K.rbox(.0025, .034, .016, .001, 1); e.rotateY(.6); e.translate(0, .028, 0); return e; }), M.black()); q.rotation.x = a; rot.add(q); } rot.position.x = .008; fan.add(rot); fan.position.y = YT + .115; gl.add(fan);
      const jet = LAB.jet(18, .26, [.075, .075], .0014); fan.add(jet); jet.rotation.y = Math.PI; jet.position.x = -.02;
      const mon = LAB.monitor(root, b, .7, .37, 0, .64, -.26, 780); b.build(g);
      const fA = K.vec(K.FORCE, .008), vA = K.vec(K.SPEED, .008); root.add(fA, vA);
      const s = LAB.timed({
        scene, root, mirror: s0.mirror, cull: s0.cull, cam: { target: [0, .31, 0], dir: [.28, .27, 1], w: 2.2, h: .98, wNarrow: 2.15, min: .3, max: 1.45, floor: .08 }, tmax: 4, clear() { rows.length = 0; },
        a: () => s.P.d * s.P.F / m,
        plan() { const v = s.P.v, a = s.a(), D = XB - XA, p = [[.35, 0], [2 * LN / v, v * v / (2 * LN)], [(XA - X0 - LN) / v, 0]]; const w = v * v + 2 * a * D; s.back = w <= 0; let vb; if (s.back) { p.push([-2 * v / a, a]); vb = -v; const L = XA - X0 - .02; p.push([L / v, 0], [.04 / v, v * v / .04]); } else { vb = Math.sqrt(w); p.push([a ? (vb - v) / a : D / v, a], [(XE - .02 - XB) / vb, 0], [.04 / vb, -vb * vb / .04]); } s.vb = vb; return K.motion(X0, 0, p); },
        reset() { s.mo = s.plan(); s.tmax = s.mo.T; s.logged = false; s.restart(); },
        zoneOn: () => s.q.i === 3 && s.P.d !== 0 && !s.done, entered: () => s.t >= s.mo.parts[3].t, left: () => s.t >= s.mo.parts[4].t,
        sync() {
          const q = s.q = s.mo.at(s.t); if (s.done) q.v = 0; const x = q.x; gl.position.x = x; const tip = Math.min(x - .083, X0 + LN - .083); pt.position.set(tip, .165, 0); plunger.position.set(tip - .045, .165, 0);
          const on = s.zoneOn(); fan.rotation.y = s.P.d < 0 ? Math.PI : 0; rot.rotation.x = on ? s.t * 41 : 0; jet.set(s.t, on, .6 + s.P.F * 8); zn.material.opacity = on ? .3 : .12;
          fA.visible = false; if (on) fA.put([x, YT + .215, 0], [s.P.d, 0, 0], .05 + s.P.F * 2); vA.put([x, YT + .275, 0], [Math.sign(q.v) || 1, 0, 0], Math.abs(q.v) > .004 ? Math.abs(q.v) * .45 : 0);
          K.say(gate[0], 'GATE A', s.entered() ? F(s.P.v, 2) + ' m/s' : '– –'); K.say(gate[1], 'GATE B', s.left() && !s.back ? F(s.vb, 2) + ' m/s' : '– –');
          const n = Math.floor(s.t * 30); mon.set([n, s.P.d, s.P.F, s.P.v].join(), (c, w, h) => {
            const L = 100, B = h - 74, TP = 92, vm = 1.2, y0 = s.back ? (B + TP) / 2 : B, k = (y0 - TP) / vm, X = t => L + (w - L - 40) * t / s.mo.T; c.fillStyle = 'rgba(255,80,115,.16)'; const p3 = s.mo.parts[3]; if (s.P.d) c.fillRect(X(p3.t), TP, X(p3.t + p3.d) - X(p3.t), B - TP);
            c.strokeStyle = 'rgba(120,200,240,.25)'; c.lineWidth = 2; for (let v = s.back ? -1 : 0; v <= 1.01; v += .5) { c.beginPath(); c.moveTo(L, y0 - v * k); c.lineTo(w - 40, y0 - v * k); c.stroke(); c.fillStyle = '#a9c8dc'; c.font = '600 28px system-ui,sans-serif'; c.textAlign = 'right'; c.fillText(F(v, 1), L - 14, y0 - v * k + 10); }
            c.textAlign = 'left'; c.fillStyle = '#dff3ff'; c.font = '700 36px system-ui,sans-serif'; c.fillText(s.back ? 'Velocity (m/s), + is to the right' : 'Speed (m/s)', 34, 54); c.textAlign = 'right'; c.fillStyle = '#a9c8dc'; c.font = '600 28px system-ui,sans-serif'; c.fillText('time', w - 40, h - 26); if (s.P.d) { c.fillStyle = '#ff8aa0'; c.textAlign = 'center'; c.fillText('force on', (X(p3.t) + X(p3.t + p3.d)) / 2, h - 26); }
            c.strokeStyle = '#54c8ff'; c.lineWidth = 8; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= 200; i++) { const t = Math.min(s.t, s.mo.T * i / 200); c.lineTo(X(t), y0 - s.mo.at(t).v * k); if (t >= s.t) break; } c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(X(s.t), y0 - s.mo.at(s.t).v * k, 9, 0, 7); c.fill(); });
        },
        clock: () => !s.t ? 'ready' : s.done ? 'finished' : 't = ' + F(s.t) + ' s',
        read() {
          const d = s.P.d, on = s.zoneOn(), L = s.left(), dv = Math.abs(s.vb) - s.P.v; if (L && !s.logged && LAB.app.mode === 'manual') { s.logged = true; rows.unshift([d ? (d > 0 ? 'Forwards ' : 'Backwards ') + F(s.P.F, 2) + ' N' : 'None', F(s.P.v, 2), s.back ? 'turned back' : F(s.vb, 2)]); rows.length = Math.min(rows.length, 5); }
          let v = ['equation', 'Ready to launch', 'The fan works only while the glider is between the two gates.'];
          if (s.entered()) v = !d ? ['equation rest', 'No force: speed unchanged', 'Nothing pushes along the track, so the speed stays at ' + F(s.P.v, 2) + ' m/s.'] : !L ? ['equation', d > 0 ? 'Force along the motion: speeding up' : s.q.v >= 0 ? 'Force against the motion: slowing down' : 'Same force, now along the motion: speeding up', d > 0 ? 'The force and the velocity point the same way.' : s.q.v >= 0 ? 'The force and the velocity point opposite ways.' : 'The glider has stopped and turned. The force now points along its new motion.'] : ['equation rest', s.back ? 'The glider was turned back' : `Speed ${dv > 0 ? 'gained' : 'lost'}: ${F(Math.abs(dv), 2)} m/s`, s.back ? 'The backward force stopped the glider and then moved it the other way.' : 'After the force ends, the speed stays the same again.'];
          return { r: { f: on ? F(s.P.F, 2) + ' N ' + (d > 0 ? '→' : '←') : '0 N', v: F(Math.abs(s.q.v), 2) + ' m/s', a: s.entered() ? F(s.P.v, 2) + ' m/s' : '–', b: L ? F(Math.abs(s.vb), 2) + ' m/s' + (s.back ? ' ←' : '') : '–' }, verdict: v, table: { head: ['Force', { t: 'Gate A (m/s)' }, { t: 'Gate B (m/s)' }], rows: rows.length ? rows.map(r => r.slice()) : [['Launch in Manual mode', '–', '–']] } };
        }
      });
      s.labels = [{ cls: 'amber', text: () => s.zoneOn() ? `Force ${F(s.P.F, 2)} N` : '', at: v => v.set(gl.position.x + s.P.d * (.05 + s.P.F * 2), YT + .215, 0), pr: 6, lift: -10 }, { cls: 'cyan', text: () => vA.visible ? 'Velocity' : '', at: v => v.set(gl.position.x + Math.sign(s.q.v) * .08, YT + .28, 0), pr: 5, lift: 8 }, { text: () => !s.t ? 'Glider with fan' : '', at: v => v.set(gl.position.x, YT + .18, 0), pr: 3 }, { text: 'Force zone', at: v => v.set(0, .002, .15), lift: -14, pr: 2 }, { text: () => !s.t ? 'Air track' : '', at: v => v.set(.7, .13, .05), lift: -40, pr: 1 }];
      return s;
    }
  });
})();

/* ===== tabs/3-change-in-direction ===== */
/* Tab 3: a puck on an air table crosses a zone where side jets push it with a constant force at right angles to its first direction. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, m = .25, HX = .64, HZ = .42, X0 = -.55, LN = .05, ZW = .18, PR = .04, one = [1, 1, 1], ZERO = [0, 0, 0], DEG = 180 / Math.PI;
  LAB.tabs.push({
    nav: 'Change in direction', title: 'Force from the side', startLabel: 'Launch', hold: 3.2,
    explain: 'When a force pushes a moving object from the side, its path bends towards the direction of the force. Here, air jets push a floating puck.',
    params: [
      { key: 'side', type: 'choice', label: 'Jets push the puck towards the', def: 1, physical: true, options: [{ v: 1, label: 'Back' }, { v: 0, label: 'Jets off' }, { v: -1, label: 'Front' }] },
      { key: 'F', type: 'range', label: 'Size of the force', min: .02, max: .2, step: .02, dec: 2, unit: 'N', def: .12, physical: true },
      { key: 'v', type: 'range', label: 'Launch speed', min: .4, max: 1, step: .1, dec: 1, unit: 'm/s', def: .6, physical: true }
    ],
    reads: [{ k: 'f', label: 'Force from the jets', c: 'amber' }, { k: 'd', label: 'Direction turned by', c: 'cyan' }, { k: 'a', label: 'Speed before' }, { k: 'v', label: 'Speed now' }],
    steps: ['Launch with the jets off. The puck keeps to a straight line.', 'Switch on the back or the front push and launch again.', 'Double the force. Compare the angle of the turn.', 'Raise the launch speed. The faster puck turns less.'],
    remember: ['A force from the side changes the direction of motion.', 'The path bends towards the direction in which the force acts.', 'When the force ends, the object moves on in a straight line in its new direction.'],
    auto: [{ set: { side: 0, F: .12, v: .6 }, say: 'Jets off: the puck moves in a straight line.' }, { set: { side: 1, F: .12, v: .6 }, say: 'A push towards the back bends the path.' }, { set: { side: -1, F: .2, v: .6 }, say: 'A larger push towards the front bends it more.' }, { set: { side: 1, F: .12, v: 1 }, say: 'A faster puck is turned less by the same force.' }],
    note: 'Dots mark every 0.1 s. Simplified: no friction, and a constant push inside the zone.',
    build() {
      const { scene, root } = LAB.engine.stage(2.1), s0 = { root }, b = new K.Batch(), g = new T.Group(), Y = LAB.AIR; LAB.island(s0, 2.1, 1.25); root.add(g); LAB.airTable(root, b, HX, HZ);
      const jets = [1, -1].map(q => { // q = 1: the bar in front pushes towards the back
        const z = q * (HZ + .1); b.add(K.rbox(.42, .06, .07, .016), M.shell(), [0, Y + .035, z]).add(K.rbox(.36, .02, .03, .008), M.paint(0xff9d1e), [0, Y + .072, z]).add(K.rbox(.4, .09, .05, .014), M.black(), [0, .045, z + q * .004]).add(K.tube([[.2, Y + .03, z], [.3, Y + .03, z + q * .015], [.36, .06, z + q * .02], [.44, .012, z + q * .015], [.6, .012, z]], .01, 50, 12), M.black()); for (let i = 0; i < 10; i++) b.add(K.zlathe([[0, 0], [.01, 0], [.0065, .026], [0, .026]], 18), M.steel(), [-.162 + i * .036, Y + .024, z - q * .034], [q > 0 ? Math.PI : 0, 0, 0]);
        const j = LAB.jet(34, .82, [.012, .34], .0019, 5 + q); j.position.set(0, Y + .024, z - q * .06); j.rotation.y = q * Math.PI / 2; root.add(j); return { q, j }; });
      const zn = LAB.zone(new T.PlaneGeometry(2 * ZW, 2 * HZ).rotateX(-Math.PI / 2), 0xff4468, .16); zn.position.set(0, Y - .006, 0); root.add(zn);
      // launcher
      b.add(K.rbox(.14, .07, .11, .016), M.shell(), [-HX - .12, Y + .02, 0]).add(K.rbox(.1, .1, .08, .014), M.black(), [-HX - .12, .05, 0]).add(K.rbox(.07, .012, .05, .005), M.cyan(1.4), [-HX - .12, Y + .056, 0], ZERO, one, true).add(K.cyl(.017, .017, .06, 28), M.paint(0xff9d1e), [-HX - .03, Y + .03, 0], [0, 0, Math.PI / 2]); const rod = K.mesh(K.cyl(.006, .006, 1, 18), M.chrome(), null, [0, 0, Math.PI / 2]), pad = K.mesh(K.rbox(.01, .014, .05, .004), M.rubber()); root.add(rod, pad);
      const mon = LAB.monitor(root, b, .3, .19, .79, .33, -.36, 512); mon.rotation.y = 0; b.build(g);
      const puck = LAB.puck(PR); root.add(puck); const dots = LAB.dots(root, 60, .0095, 0x7fe0ff, .95), gh = new T.Group(); root.add(gh); for (let i = 0; i < 26; i++) gh.add(K.mesh(K.once('gh', () => new T.PlaneGeometry(.022, .004).rotateX(-Math.PI / 2)), K.once('ghm', () => new T.MeshBasicMaterial({ color: 0xd6e6f2, transparent: true, opacity: .75, depthWrite: false })), [X0 + .1 + i * .044, Y - .0055, 0], null, false));
      const arc = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: 0x5fb8ff, transparent: true, opacity: .45, side: T.DoubleSide, depthWrite: false })); arc.position.y = Y - .005; root.add(arc);
      const fA = K.vec(K.FORCE, .007), vA = K.vec(K.SPEED, .007), v0 = K.vec(K.SPEED, .0035); root.add(fA, vA, v0);
      const s = LAB.timed({
        scene, root, mirror: s0.mirror, cull: s0.cull, cam: { target: [.03, .09, .02], dir: [.04, 1.0, 1], w: 1.72, h: 1.0, wNarrow: 1.72, min: .35, max: 1.5, floor: .05 }, tmax: 3, rate: () => .6,
        at(t) { const v = s.P.v, a = s.P.side * s.P.F / m, t0 = .25, tl = 2 * LN / v, t1 = t0 + tl + (-ZW - X0 - LN) / v, tz = 2 * ZW / v; let x = X0, vx = 0; if (t > t0) { const u = t - t0; if (u < tl) { const q = v / tl; x += q * u * u / 2; vx = q * u; } else { x += LN + v * (u - tl); vx = v; } } const u = K.clamp(t - t1, 0, tz), w = Math.max(0, t - t1 - tz); return { x, vx, z: -a * u * u / 2 - a * tz * w, vz: -a * u, on: t > t1 && t < t1 + tz, past: t >= t1 + tz }; },
        reset() { let t = 0; for (; t < 9; t += .002) { const q = s.at(t); if (q.x > HX - PR - .002 + .02 || Math.abs(q.z) > HZ - PR + .015) break; } s.tmax = t; s.restart(); },
        ang: q => Math.atan2(Math.abs(q.vz), q.vx || 1) * DEG,
        sync() {
          const q = s.q = s.at(s.t), on = q.on && s.P.side !== 0 && !s.done; puck.position.set(q.x, Y - .004, q.z); const tip = Math.min(q.x, X0 + LN) - PR - .006; pad.position.set(tip, Y + .01, 0); const bk = -HX - .03; rod.position.set((tip + bk) / 2, Y + .014, 0); rod.scale.y = Math.max(.001, Math.abs(tip - bk));
          jets.forEach(o => o.j.set(s.t, on && o.q === s.P.side, .8 + s.P.F * 4)); zn.material.opacity = on ? .3 : .12;
          const L = []; for (let t = .25; t <= s.t + 1e-6; t += .1) { const w = s.at(t); L.push([w.x, Y - .004, w.z]); } dots.put(L);
          fA.visible = vA.visible = v0.visible = false; if (on) fA.put([q.x, Y + .05, q.z], [0, 0, -s.P.side], .05 + s.P.F * .9); if (q.vx > .01 && !s.done) vA.put([q.x, Y + .07, q.z], [q.vx, 0, q.vz], Math.hypot(q.vx, q.vz) * .27);
          const A = s.ang(q) / DEG; arc.visible = q.past && A > .02; if (arc.visible) { const k = q.vz / q.vx, xc = ZW - s.at(s.t).z / k + (q.x - ZW), zc = 0, r = .2, n = 24, P = []; for (let i = 0; i < n; i++) { const p = i / n * A, w = (i + 1) / n * A, sg = Math.sign(q.vz); P.push(0, 0, 0, r * Math.cos(p), 0, sg * r * Math.sin(p), r * Math.cos(w), 0, sg * r * Math.sin(w)); } if (arc.key !== A) { arc.key = A; arc.geometry.dispose(); arc.geometry = new T.BufferGeometry(); arc.geometry.setAttribute('position', new T.Float32BufferAttribute(P, 3)); } arc.position.x = q.x - q.z / k; s.arc = [arc.position.x + .24, q.vz > 0 ? .05 : -.05]; }
          K.say(mon, 'TURNED BY', F(s.ang(q), 0) + '°');
        },
        clock: () => !s.t ? 'ready' : s.done ? 'the puck reached the edge' : 't = ' + F(s.t) + ' s',
        read() {
          const q = s.q, on = q.on && s.P.side && !s.done, A = s.ang(q), to = s.P.side > 0 ? 'back' : 'front', sp = Math.hypot(q.vx, q.vz); let v = ['equation', 'Ready to launch', 'The dashed line shows the straight path without a side force.'];
          if (q.vx) v = !s.P.side ? ['equation rest', 'No force: direction unchanged', 'Nothing pushes the puck, so it keeps its speed and its direction.'] : on ? ['equation', `Pushed towards the ${to}: the path bends`, 'The velocity arrow turns towards the force arrow.'] : q.past ? ['equation rest', `New direction: turned by ${F(A, 0)}°`, `The force has ended, so the path is straight again. The push also raised the speed a little, from ${F(s.P.v, 2)} to ${F(sp, 2)} m/s.`] : ['equation', 'Moving straight ahead', 'The puck has not reached the force zone yet.'];
          return { r: { f: on ? F(s.P.F, 2) + ' N to the ' + to : '0 N', d: F(A, 0) + '°', a: F(s.P.v, 2) + ' m/s', v: F(sp, 2) + ' m/s' }, verdict: v };
        }
      });
      s.labels = [{ cls: 'amber', text: () => fA.visible ? `Force ${F(s.P.F, 2)} N` : '', at: v => v.set(s.q.x - .02, Y + .05, s.q.z - s.P.side * (.05 + s.P.F * .9)), pr: 6, lift: 6 }, { cls: 'cyan', text: () => vA.visible ? 'Velocity' : '', at: v => v.set(s.q.x + s.q.vx * .27, Y + .07, s.q.z + s.q.vz * .27), pr: 5, lift: 6 }, { cls: 'cyan', text: () => arc.visible ? F(s.ang(s.q), 0) + '°' : '', at: v => v.set(s.arc[0], Y, s.arc[1]), pr: 7, lift: -8 }, { text: () => !s.t ? 'Puck' : '', at: v => v.set(X0, Y + .03, 0), pr: 3 }, { text: () => s.t ? '' : 'Force zone', at: v => v.set(0, Y, .1), lift: 0, pr: 2 }, { text: () => !s.t ? 'Air jets' : '', at: v => v.set(0, Y + .08, -HZ - .1), pr: 2 }, { text: () => s.q.past && s.P.side ? 'Path without the force' : '', at: v => v.set(.44, Y, s.P.side > 0 ? .11 : -.04), lift: 0, pr: 1 }];
      return s;
    }
  });
})();

/* ===== tabs/4-change-in-shape ===== */
/* Tab 4: a press squashes four samples. Rubber, sponge and the steel spring return to their first shape. Clay keeps its new shape. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, H0 = .07, R = H0 / 2, Y0 = .062, LIFT = .02, one = [1, 1, 1], ZERO = [0, 0, 0], ORD = ['rubber', 'clay', 'sponge', 'spring'];
  /* squash(F): the part of the height that is lost under a force F in newtons */
  const OBJ = {
    rubber: { n: 'Rubber ball', q: f => .5 * f / (f + 28), back: 1 }, clay: { n: 'Clay ball', q: f => f < 3 ? 0 : .8 * (f - 3) / (f + 17), back: 0 },
    sponge: { n: 'Sponge', q: f => .82 * f / (f + 9), back: 1 }, spring: { n: 'Steel spring', q: f => f / 1500 / H0, back: 1 }
  }, tested = {};
  LAB.tabs.push({
    nav: 'Change in shape', title: 'Squash it, then let go', startLabel: 'Press', noVeil: true, hold: 1.2,
    explain: 'A force can change the shape of an object. Some objects spring back when the force ends. Others keep their new shape.',
    params: [
      { key: 'o', type: 'choice', label: 'Sample', def: 'rubber', options: ORD.map(v => ({ v, label: OBJ[v].n })) },
      { key: 'F', type: 'range', label: 'Force of the press', min: 0, max: 50, step: 1, dec: 0, unit: 'N', def: 40 },
      { key: 'act', type: 'pad', label: 'Sample controls', options: [{ v: 'free', label: 'Release' }, { v: 'new', label: 'New sample' }] }
    ],
    reads: [{ k: 'f', label: 'Force on the sample', c: 'amber' }, { k: 'h0', label: 'Height at the start' }, { k: 'h', label: 'Height now', c: 'cyan' }, { k: 'c', label: 'Change in height' }], table: true, tableTitle: 'What happens after release?',
    steps: ['Choose a sample and move the force slider.', 'Compare the sample with its first height, marked by the blue line.', 'Press Release. See whether the sample springs back.', 'Test all four samples and complete the table.'],
    remember: ['A force can squash, stretch, bend or twist an object.', 'Elastic objects return to their first shape when the force ends.', 'Clay keeps its new shape. Even elastic objects can be damaged by too large a force.'],
    auto: [{ set: { o: 'rubber', F: 50 }, say: 'The rubber ball gets shorter and wider, then springs back.' }, { set: { o: 'clay', F: 50 }, say: 'The clay ball is flattened and stays flat.' }, { set: { o: 'sponge', F: 25 }, say: 'The sponge squashes easily and springs back.' }, { set: { o: 'spring', F: 40 }, say: 'The spring gets shorter, then returns to its first length.' }],
    note: 'Simplified: typical stiffness for each sample.',
    build() {
      const { scene, root } = LAB.engine.stage(1.1), s0 = { root }, b = new K.Batch(), g = new T.Group(); LAB.island(s0, 2.1, .95, { plain: true }); root.add(g); const CX = -.1;
      // press frame
      b.add(K.rbox(.36, .04, .26, .012), M.shell(0xd3dce4), [CX, .024, 0]).add(K.rbox(.34, .006, .24, .003, 1), M.frame(0x33404f), [CX, .045, 0]).add(K.box(.3, .005, .002), M.cyan(1.9), [CX, .024, .1305], ZERO, one, true).add(K.lathe([[0, 0], [.064, 0], [.064, .012], [.06, .014], [0, .014]], 64), M.steel(), [CX, .048, 0]);
      for (const x of [-.135, .135]) b.add(K.cyl(.013, .013, .34, 32), M.chrome(), [CX + x, .215, -.03]).add(K.cyl(.022, .024, .02, 32), M.black(), [CX + x, .056, -.03]).add(K.cyl(.02, .02, .014, 32), M.paint(0xff9d1e), [CX + x, .382, -.03]); b.add(K.rbox(.34, .05, .11, .016), M.shell(), [CX, .355, -.02]).add(K.cyl(.036, .036, .07, 40), M.shell(0xe4e9ee), [CX, .41, 0]).add(K.cyl(.038, .038, .012, 40), M.black(), [CX, .445, 0]).add(K.box(.1, .005, .002), M.cyan(1.7), [CX, .355, .0355], ZERO, one, true);
      const mv = new T.Group(), mb = new K.Batch(); mb.add(K.lathe([[0, 0], [.058, 0], [.06, .002], [.06, .011], [.03, .016], [.02, .03], [0, .03]], 64), M.steel(), [CX, 0, 0]).add(K.cyl(.024, .024, .03, 36), M.paint(0xff9d1e), [CX, .043, 0]).add(K.rbox(.3, .016, .03, .006), M.shell(), [CX, .07, -.03]).add(K.cyl(.012, .012, .26, 28), M.chrome(), [CX, .18, 0]); for (const x of [-.135, .135]) mb.add(K.cyl(.02, .02, .036, 32), M.black(), [CX + x, .07, -.03]); mb.build(mv); g.add(mv);
      // height scale: millimetres, 0 at the lower plate
      const st = K.mesh(new T.PlaneGeometry(.032, .096), new T.MeshStandardMaterial({ roughness: .5, map: K.canvasTex(256, 768, (c, w, h) => { c.fillStyle = '#e9f0f5'; c.fillRect(0, 0, w, h); c.fillStyle = '#0c2340'; c.textBaseline = 'middle'; for (let i = 0; i <= 90; i += 2) { const y = h - (i / 1000 + .003) / .096 * h, B = i % 10 === 0; c.fillRect(0, y - 1.5, B ? 90 : 50, 3); if (B && i) { c.font = '700 44px system-ui,sans-serif'; c.fillText(i / 10, 110, y); } } c.font = '700 34px system-ui,sans-serif'; c.fillText('cm', 190, h - 40); }) }), [CX + .092, Y0 - .003 + .048, .012], null, false); g.add(st); b.add(K.rbox(.036, .1, .005, .002), M.black(), [CX + .092, Y0 + .046, .008]);
      const line = K.mesh(K.box(.125, .0009, .0009), M.glow(0x46cfff, 2.2), [CX + .012, Y0 + H0, .062], null, false), now = K.mesh(K.box(.03, .0016, .002), M.glow(0xff2f55, 1.6), [CX + .09, Y0 + H0, .0135], null, false); g.add(line, now);
      // samples
      const S = {}; const fing = K.once('claytx', () => K.canvasTex(256, 256, (c, w) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, w); const r = K.rng(8); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${r() < .5 ? 20 : 230},128,128,.10)`; c.beginPath(); c.ellipse(r() * w, r() * w, 6 + r() * 22, 4 + r() * 10, r() * 3, 0, 7); c.fill(); } }, { data: true }));
      S.rubber = LAB.softBall(R, new T.MeshPhysicalMaterial({ color: 0xd4213f, roughness: .42, clearcoat: .5, clearcoatRoughness: .3 })); S.clay = LAB.softBall(R, new T.MeshStandardMaterial({ color: 0xb7673c, roughness: .92, bumpMap: fing, bumpScale: .0022 }));
      const spg = new T.Group(), pores = K.canvasTex(512, 512, (c, w) => { c.fillStyle = '#f2c230'; c.fillRect(0, 0, w, w); const r = K.rng(6); for (let i = 0; i < 620; i++) { c.fillStyle = `rgba(${120 + r() * 40 | 0},${80 + r() * 20 | 0},10,${.35 + r() * .5})`; c.beginPath(); c.ellipse(r() * w, r() * w, 2 + r() * 9, 2 + r() * 7, r() * 3, 0, 7); c.fill(); } }); const sg = K.rbox(.1, H0, .075, .006, 3), su = sg.attributes.uv; for (let i = 0; i < su.count; i++) su.setXY(i, su.getX(i) * 11, su.getY(i) * 11); pores.wrapS = pores.wrapT = T.RepeatWrapping; spg.add(K.mesh(sg, new T.MeshStandardMaterial({ map: pores, roughness: 1 }))); S.sponge = spg;
      const n = 7, seg = 260, rs = 10, wr = .0026, cr = .024, cy = new Float32Array((seg + 1) * (rs + 1)), hg = (() => { const p = []; for (let i = 0; i <= seg; i++) { const a = i / seg * n * K.TAU, u = i / seg, e = .09, y = u < e ? 0 : u > 1 - e ? 1 : (u - e) / (1 - 2 * e); p.push(new T.Vector3(cr * Math.cos(a), wr + y * (H0 - 2 * wr), cr * Math.sin(a))); } const c = new T.CatmullRomCurve3(p), t = new T.TubeGeometry(c, seg, wr, rs); for (let i = 0; i <= seg; i++) { const y = c.getPointAt(i / seg).y; for (let j = 0; j <= rs; j++) cy[i * (rs + 1) + j] = y; } return t; })(), hp = hg.attributes.position, off = cy.map((y, i) => hp.getY(i) - y); S.spring = K.mesh(hg, M.metal(0xc9d3db, .2)); S.spring.frustumCulled = false;
      ORD.forEach(k => { S[k].position.set(CX, Y0, 0); g.add(S[k]); });
      const mon = LAB.monitor(root, b, .25, .3, .21, .25, -.1, 640); mon.rotation.y = 0;
      // tray with spare samples
      b.add(K.rbox(.2, .012, .11, .005), M.shell(), [-.41, .008, .0]).add(K.rbox(.19, .004, .1, .002, 1), M.black(), [-.41, .014, 0]).add(new T.SphereGeometry(.02, 32, 24), LAB.phy('sp-r', { color: 0xd4213f, roughness: .42, clearcoat: .5 }), [-.465, .036, .015]).add(new T.SphereGeometry(.02, 32, 24), LAB.std('sp-c', { color: 0xb7673c, roughness: .92 }), [-.415, .036, -.01]).add(K.rbox(.05, .028, .036, .003), LAB.std('sp-s', { color: 0xe0b02a, roughness: 1 }), [-.355, .03, .01]); b.build(g);
      const fT = K.vec(K.FORCE, .005); root.add(fT); const cur = { f: 0, gap: 1, set: 0, o: 'rubber', max: 0 };
      const s = LAB.timed({
        scene, root, mirror: s0.mirror, cull: s0.cull, live: true, cur, tmax: 6.4, cam: { target: [.015, .2, 0], dir: [.16, .27, 1], w: .72, h: .42, wNarrow: .7, min: .35, max: 1.8, floor: .05, pan: .2 },
        fresh() { cur.set = 0; cur.max = 0; cur.f = 0; cur.gap = 1; cur.o = s.P.o; },
        reset() { s.free = false; s.fresh(); s.restart(); if (LAB.app.mode === 'manual') s.manual(); }, manual() { s.t = s.tmax; s.done = true; s.free = true; }, onParam(k) { s.t = s.tmax; s.done = true; if (k === 'o') { s.fresh(); s.free = true; } if (k === 'F') s.free = false; },
        action(k, v) { s.t = s.tmax; s.done = true; s.free = true; if (v === 'new') s.fresh(); }, nudge: false,
        want: () => LAB.app.mode === 'manual' ? (s.free ? 0 : s.P.F) : s.t > .5 && s.t < 3.9 ? s.P.F : 0,
        ease(dt) { const w = s.want(); if (w > 0 && cur.gap > 0) { cur.gap = Math.max(0, cur.gap - dt * 2.6); return true; } if (Math.abs(w - cur.f) > 1e-6) { cur.f += Math.sign(w - cur.f) * Math.min(Math.abs(w - cur.f), dt * 32); if (!OBJ[cur.o].back) cur.set = Math.max(cur.set, OBJ[cur.o].q(cur.f)); cur.max = Math.max(cur.max, cur.f); if (cur.f === 0 && cur.max >= 5) tested[cur.o] = 1; return true; } if (w === 0 && cur.gap < 1) { cur.gap = Math.min(1, cur.gap + dt * 1.6); return true; } return false; },
        q: () => Math.max(OBJ[cur.o].q(cur.f), OBJ[cur.o].back ? 0 : cur.set), h: () => H0 * (1 - s.q()),
        sync() {
          const k = cur.o, q = s.q(), h = s.h(); ORD.forEach(o => { S[o].visible = o === k; });
          if (k === 'rubber' || k === 'clay') { const e = 2 + (k === 'clay' ? 4.2 : 3.4) * q; S[k].shape(h / 2, h / 2, e, e); S[k].position.y = Y0 + h / 2; }
          if (k === 'sponge') { S[k].position.y = Y0 + h / 2; S[k].children[0].scale.set(1 + .06 * q, 1 - q, 1 + .06 * q); }
          if (k === 'spring') { const z = (h - 2 * wr) / (H0 - 2 * wr); if (S.spring._z !== z) { S.spring._z = z; for (let i = 0; i < hp.count; i++) hp.setY(i, wr + (cy[i] - wr) * z + off[i]); hp.needsUpdate = true; } }
          const top = Y0 + h + (cur.f > 0 ? 0 : (Y0 + H0 + LIFT - Y0 - h) * K.smooth(cur.gap)); mv.position.y = top; now.position.y = Y0 + h;
          fT.visible = false; if (cur.f > .2) { const L = .02 + cur.f * .0011, w = .078; fT.put([CX - w, top + L, .03], [0, -1, 0], L); }
          mon.set([k, F(cur.f, 1), F(q, 4)].join(), (c, w, H) => {
            c.textAlign = 'center'; c.fillStyle = '#dff3ff'; c.font = '700 52px system-ui,sans-serif'; c.fillText(OBJ[k].n, w / 2, 74); const u = 3300, bx = w / 2, by = 480; c.strokeStyle = 'rgba(80,215,255,.9)'; c.lineWidth = 4; c.setLineDash([14, 10]);
            const out = (hh, bb, e) => { c.beginPath(); if (k === 'sponge' || k === 'spring') { const W = (k === 'sponge' ? .1 * (1 + .06 * (1 - hh / H0)) : .053) * u; c.rect(bx - W / 2, by - hh * u, W, hh * u); } else for (let i = 0; i <= 80; i++) { const a = i / 80 * K.TAU, C = Math.cos(a), Z = Math.sin(a), P = v => Math.sign(v) * Math.pow(Math.abs(v), 2 / e); c.lineTo(bx + bb * P(C) * u, by - hh / 2 * u - hh / 2 * P(Z) * u); } };
            out(h, S[k].width || R, 2 + (k === 'clay' ? 4.2 : 3.4) * q); c.setLineDash([]); c.fillStyle = { rubber: '#d4213f', clay: '#b7673c', sponge: '#e0b02a', spring: '#8fa3b3' }[k]; c.fill(); c.setLineDash([14, 10]); out(H0, R, 2); c.stroke(); c.setLineDash([]); c.fillStyle = '#5d7d93'; c.fillRect(70, by, w - 140, 8);
            c.fillStyle = '#7fe3ff'; c.font = '600 32px system-ui,sans-serif'; c.fillText('dashed line: first shape', w / 2, 180); c.fillStyle = '#a9c8dc'; c.font = '600 38px system-ui,sans-serif'; c.fillText('Force', w * .27, 575); c.fillText('Height', w * .73, 575); c.font = '800 74px system-ui,sans-serif'; c.fillStyle = '#ff6b86'; c.fillText(F(cur.f, 0) + ' N', w * .27, 665); c.fillStyle = '#6db8ff'; c.fillText(F(h * 100, 1) + ' cm', w * .73, 665);
          });
        },
        clock: () => cur.f > 0 ? s.want() < cur.f ? 'releasing' : 'pressing' : cur.gap < 1 && s.want() ? 'the press is moving down' : cur.max ? 'released' : 'ready',
        read() {
          const o = OBJ[cur.o], q = s.q(), n = o.n.toLowerCase(); let v = ['equation', 'No force: first shape', 'Set a force and watch the sample.'];
          if (cur.f > 0) v = ['equation', q > .003 ? 'The force changes its shape' : 'No visible change yet', cur.o === 'sponge' ? 'Air leaves the small holes, so the sponge gets much shorter.' : cur.o === 'spring' ? 'The coils move closer together.' : q > .003 ? `The ${n} gets shorter and wider. Its volume stays the same.` : 'A small force is not enough to change this sample visibly.'];
          else if (cur.max) v = o.back ? ['equation rest', 'It springs back', `The force has ended and the ${n} has returned to its first shape.`] : cur.set > 0 ? ['equation rest', 'It keeps its new shape', 'The force has ended, but the clay stays flat.'] : ['equation', 'No lasting change', 'The force was too small to flatten the clay.'];
          return { r: { f: F(cur.f, 0) + ' N', h0: F(H0 * 100, 1) + ' cm', h: F(s.h() * 100, 1) + ' cm', c: q > .0005 ? F(-q * H0 * 100, 1) + ' cm' : '0 cm' }, verdict: v, table: { head: ['Sample', 'After release'], rows: ORD.map(k => [OBJ[k].n, tested[k] ? OBJ[k].back ? 'Returns to its first shape' : 'Keeps the new shape' : 'not tested yet']) } };
        }
      });
      s.labels = [{ cls: 'amber', text: () => cur.f > .2 ? `Force ${F(cur.f, 0)} N` : '', at: v => v.set(CX - .078, mv.position.y + .02 + cur.f * .0011, .03), pr: 6, lift: 4 }, { text: () => OBJ[cur.o].n, at: v => v.set(CX, Y0 - .012, .064), lift: -28, pr: 5 }, { cls: 'cyan', text: 'First height', at: v => v.set(CX + .075, Y0 + H0, .062), lift: 26, pr: 2 }, { text: () => cur.f ? '' : 'Press', at: v => v.set(CX, .45, 0), lift: 8, pr: 1 }];
      return s;
    }
  });
})();

/* ===== tabs/5-all-together ===== */
/* Tab 5: a dropped ball meets a steel plate. The motion is calculated in very small time steps and played back in slow motion.
   Contact force: k·x^1.5·(1 + c·v) for the two bouncing balls, and a force that grows with the squash but gives no push back for clay. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, G = 9.8, YP = .08, one = [1, 1, 1], ZERO = [0, 0, 0];
  const BALL = { tennis: { n: 'Tennis ball', m: .058, r: .033, k: 1.05e5, e: .75 }, rubber: { n: 'Rubber ball', m: .046, r: .0265, k: 2.2e5, e: .88 }, clay: { n: 'Clay ball', m: .06, r: .026, k: 3400, e: 0 } };
  /* One drop: playback samples every 1/120 s with the real time, height of the ball's lowest free point, velocity, force and squash */
  const drop = (o, h) => K.once(`drop${o}${h}`, () => {
    const B = BALL[o], v0 = Math.sqrt(2 * G * h), c = B.e ? 1.12 * (1 - B.e) / v0 / Math.max(B.e, .3) * 1.35 : 0; let y = h, v = 0, t = 0, x = 0, set = 0, f = 0, hit = 0, up = 0, tail = 0; const S = [], dT = 1 / 120, xm = B.e ? Math.pow(1.25 * B.m * v0 * v0 / B.k, .4) : v0 * Math.sqrt(B.m / B.k), slow = (B.e ? 2.94 : 1.57) * xm / v0 / 2.8;
    for (let i = 0; i < 20000; i++) {
      S.push({ t, y, v, f, x: Math.max(x, set), hit, up }); const near = K.clamp(y / .03, 0, 1), rate = tail && !B.e ? K.lerp(slow, .4, K.clamp(tail / .8, 0, 1)) : slow * Math.pow(.42 / slow, near); let left = dT * rate; const st = Math.min(2e-5, left);
      if (hit && up && v <= 0 && y > 0) break; if (!B.e && set && v === 0) { tail += dT; t += left; f = B.m * G; if (tail > 1.7) break; continue; }
      while (left > 1e-12) { const q = Math.min(st, left); left -= q; t += q; x = Math.max(0, -y); f = 0; if (x > 0) { if (!hit) hit = t; f = B.e ? Math.max(0, B.k * Math.pow(x, 1.5) * (1 - c * v)) : B.k * x; } v += (f / B.m - G) * q; y += v * q; if (hit && v > 0 && !up) { if (!B.e) { v = 0; set = -y; x = set; break; } up = t; } }
    }
    const fm = Math.max(...S.map(q => q.f)), ln = S.find(q => q.up && q.y > 0); return { S, T: (S.length - 1) * dT, fm, v1: Math.max(...S.map(q => -q.v)), v2: ln ? ln.v : 0, xm: Math.max(...S.map(q => q.x)), top: S[S.length - 1].y, tc: ln ? ln.t - ln.hit : 0 };
  });
  LAB.drop = drop;
  LAB.tabs.push({
    nav: 'All together', title: 'One hit, three effects', startLabel: 'Drop', hold: 3,
    explain: 'When a ball hits a plate, the push of the plate changes its speed, its direction and its shape within a few thousandths of a second.',
    params: [
      { key: 'o', type: 'choice', label: 'Ball', def: 'tennis', physical: true, options: Object.keys(BALL).map(v => ({ v, label: BALL[v].n })) },
      { key: 'h', type: 'range', label: 'Drop height', min: .2, max: .6, step: .1, dec: 1, unit: 'm', def: .5, physical: true },
      { key: 't', type: 'time', label: 'Move through the film', min: 0, max: 8, step: .02, fmt: () => LAB.app.sim && LAB.app.sim.q ? F(LAB.app.sim.q.t * 1000, 1) + ' ms' : '' }
    ],
    reads: [{ k: 'f', label: 'Push of the plate', c: 'amber' }, { k: 'v', label: 'Speed', c: 'cyan' }, { k: 'd', label: 'Direction' }, { k: 'x', label: 'Squashed by' }], table: true, tableTitle: 'Before and after the hit',
    steps: ['Press Drop and watch the high-speed camera.', 'Drag the film slider to the moment of the hit.', 'Find the point where the ball is flattest. Its speed is zero for an instant.', 'Change to the clay ball. Which effects are different?'],
    remember: ['One force can change speed, direction and shape at the same time.', 'The Earth’s pull speeds the ball up while it falls and slows it down while it rises.', 'The rubber and the tennis ball regain their shape. The clay ball stays flat and does not bounce.'],
    auto: [{ set: { o: 'tennis', h: .5 }, say: 'The tennis ball is flattened, stops and bounces back.' }, { set: { o: 'rubber', h: .5 }, say: 'The rubber ball bounces higher.' }, { set: { o: 'clay', h: .5 }, say: 'The clay ball stops and stays flat.' }],
    note: 'Simplified contact, no air resistance. The two force arrows use different scales.',
    build() {
      const { scene, root } = LAB.engine.stage(1.7), s0 = { root }, b = new K.Batch(), g = new T.Group(), CX = -.22; LAB.island(s0, 2.3, .95, { plain: true }); root.add(g);
      // drop tower with force plate
      b.add(K.rbox(.34, .044, .28, .012), M.shell(0xd3dce4), [CX, .026, 0]).add(K.rbox(.32, .006, .26, .003, 1), M.frame(0x33404f), [CX, .049, 0]).add(K.box(.28, .005, .002), M.cyan(1.9), [CX, .026, .1405], ZERO, one, true); for (const x of [-.06, .06]) for (const z of [-.06, .06]) b.add(K.cyl(.01, .01, .014, 20), M.metal(0xd8b25a, .3), [CX + x, .058, z]); b.add(K.rbox(.18, .016, .18, .004), M.steel(), [CX, YP - .008, 0]);
      b.add(K.rbox(.05, .78, .03, .008), M.shell(0x8d9aa8), [CX - .02, .45, -.1]).add(K.rbox(.012, .74, .006, .002, 1), M.cyan(1.1), [CX - .052, .45, -.088], ZERO, one, true);
      const st = K.mesh(new T.PlaneGeometry(.05, .72), new T.MeshStandardMaterial({ roughness: .5, map: K.canvasTex(200, 2880, (c, w, h) => { c.fillStyle = '#e9f0f5'; c.fillRect(0, 0, w, h); c.fillStyle = '#0c2340'; c.textBaseline = 'middle'; for (let i = 0; i <= 70; i++) { const y = h - (i / 100 + .005) / .72 * h, B = i % 10 === 0; c.fillRect(0, y - 2, B ? 90 : i % 5 ? 40 : 62, 4); if (B) { c.font = '700 52px system-ui,sans-serif'; c.fillText(i, 104, y); } } }) }), [CX + .075, YP - .005 + .36, -.082], null, false); g.add(st); b.add(K.rbox(.056, .73, .008, .003), M.black(), [CX + .075, YP + .355, -.087]).add(K.rbox(.12, .016, .012, .004), M.black(), [CX + .03, .5, -.094]);
      const cl = new T.Group(), cb = new K.Batch(); cb.add(K.rbox(.09, .04, .05, .01), M.shell(), [-.02, .03, -.1]).add(K.rbox(.03, .022, .1, .007), M.black(), [0, .034, -.04]).add(K.lathe([[0, .012], [.011, .006], [.014, .012], [.014, .034], [0, .034]], 36), M.paint(0xff9d1e), [0, 0, 0]).add(new T.TorusGeometry(.0145, .0014, 8, 40), M.cyan(2), [0, .018, 0], [Math.PI / 2, 0, 0], one, true).build(cl); g.add(cl);
      // high-speed camera on a small tripod
      const cam = new T.Group(), kb = new K.Batch(); kb.add(K.rbox(.1, .07, .06, .01), M.frame(0x2a333f), [0, 0, 0]).add(K.xlathe([[0, 0], [.02, 0], [.024, .006], [.024, .045], [.028, .05], [.028, .06], [.022, .06], [.02, .05], [0, .05]], 40), M.black(), [-.05, 0, 0], [0, Math.PI, 0]).add(K.cyl(.019, .019, .002, 32), LAB.phy('lens', { color: 0x10263d, roughness: .05, metalness: .6, clearcoat: 1 }), [-.106, 0, 0], [0, 0, Math.PI / 2]).add(new T.SphereGeometry(.0035, 12, 10), M.glow(0xff3355, 2.5), [.03, .036, .02], ZERO, one, true).add(K.rbox(.06, .016, .03, .006), M.black(), [0, .046, 0]).add(K.cyl(.007, .007, .06, 16), M.steel(), [0, -.06, 0]); for (let i = 0; i < 3; i++) { const a = i * K.TAU / 3 + .5; K.rod(kb, M.black(), [0, -.075, 0], [.055 * Math.cos(a), -.13, .055 * Math.sin(a)], .005, 10); } kb.build(cam); cam.position.set(CX + .29, .13, .1); cam.rotation.y = -.2; g.add(cam);
      const mon = LAB.monitor(root, b, .46, .46, .3, .5, -.16, 860); b.build(g);
      const B = {}; B.tennis = LAB.softBall(BALL.tennis.r, new T.MeshStandardMaterial({ roughness: 1, map: K.canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#c3e02a'; c.fillRect(0, 0, w, h); K.noise(c, w, h, 22000, 5, .16); c.strokeStyle = '#f7faee'; c.lineWidth = 15; c.beginPath(); for (let i = 0; i <= 200; i++) { const a = i / 200 * K.TAU; c.lineTo(i / 200 * w, h * (.5 + .27 * Math.sin(2 * a))); } c.stroke(); }) })); B.rubber = LAB.softBall(BALL.rubber.r, new T.MeshPhysicalMaterial({ color: 0x2f6fe0, roughness: .3, clearcoat: .7, clearcoatRoughness: .2 })); B.clay = LAB.softBall(BALL.clay.r, new T.MeshStandardMaterial({ color: 0xb7673c, roughness: .93 })); for (const k in B) g.add(B[k]);
      const fA = K.vec(K.FORCE, .0065), wA = K.vec(K.FORCE, .0045), vA = K.vec(K.SPEED, .006); root.add(fA, wA, vA);
      const s = LAB.timed({
        scene, root, mirror: s0.mirror, cull: s0.cull, fine: .1, cam: { target: [.03, .4, 0], dir: [.12, .18, 1], w: 1.08, h: .86, wNarrow: 1.0, min: .3, max: 1.6, floor: .06, pan: .3 }, tmax: 6,
        reset() { s.d = drop(s.P.o, +s.P.h.toFixed(1)); s.tmax = s.d.T; s.restart(); },
        at(t) { const S = s.d.S, u = K.clamp(t * 120, 0, S.length - 1.0001), i = u | 0, a = S[i], c = S[i + 1] || a, w = u - i, L = k => a[k] + (c[k] - a[k]) * w; return { t: L('t'), y: L('y'), v: L('v'), f: L('f'), x: L('x'), hit: a.hit, up: a.up }; },
        phase() { const q = s.q, c = s.P.o === 'clay'; if (!s.t) return 'ready'; if (!q.hit) return 'fall'; if (c) return Math.abs(q.v) > .02 ? 'squash' : 'flat'; if (q.y > 0) return s.done ? 'top' : 'rise'; return q.v < 0 ? 'squash' : 'push'; },
        sync() {
          const q = s.q = s.at(s.t), o = s.P.o, r = BALL[o].r, x = Math.min(q.x, r * 1.6), base = YP + Math.max(0, q.y), n = 2 + 5 * x / r, hb = r - x * .88, ht = r - x * .12; for (const k in B) B[k].visible = k === o; if (o === 'clay' && q.hit) { B[o].shape(ht, hb, 2, n); B[o].position.set(CX, YP + hb, 0); } else { B[o].shape(ht, hb, 2, n); B[o].position.set(CX, base + hb, 0); }
          cl.position.set(CX, YP + s.P.h + 2 * r - .006, 0); const cy = B[o].position.y, sp = Math.abs(q.v); fA.visible = wA.visible = vA.visible = false; const con = q.f > .8;
          if (con) fA.put([CX - r * 1.9, YP + .002, .03], [0, 1, 0], .03 + .12 * q.f / s.d.fm); else if (s.t && q.y > 0) wA.put([CX - r * 1.9, cy + .07, .03], [0, -1, 0], .07); if (sp > .03 && s.t) { const l = .02 + sp * .055; vA.put([CX + r * 1.55, q.v > 0 ? cy : cy + l, .04], [0, Math.sign(q.v), 0], l); };
          mon.set([o, s.P.h, F(s.t, 2)].join(), (c, w, h) => {
            const u = 4300, bx = w * .5, by = h * .74, H = hb + ht, b1 = B[o].width; c.fillStyle = '#0a2236'; c.fillRect(24, 24, w - 48, h - 48); c.save(); c.beginPath(); c.rect(24, 24, w - 48, h - 48); c.clip(); c.fillStyle = '#9fb2c1'; c.fillRect(24, by, w - 48, 34); c.fillStyle = '#516678'; c.fillRect(24, by + 34, w - 48, 200);
            const yb = by - Math.max(0, q.y) * u, half = (hh, e, sg) => { for (let i = 0; i <= 40; i++) { const a = (sg > 0 ? 0 : Math.PI) + i / 40 * Math.PI, C = Math.cos(a), Z = Math.sin(a), P = v => Math.sign(v) * Math.pow(Math.abs(v), 2 / e); c.lineTo(bx + b1 * P(C) * u, yb - hb * u - hh * P(Z) * u); } };
            c.beginPath(); half(ht, 2, 1); half(hb, n, -1); c.closePath(); const gr = c.createRadialGradient(bx - 50, yb - H * u * .7, 10, bx, yb - H * u * .5, 190); const col = { tennis: ['#e6ff62', '#92b012'], rubber: ['#7db0ff', '#1b4cb0'], clay: ['#dd9468', '#8a4522'] }[o]; gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); c.fillStyle = gr; c.fill();
            if (q.hit || q.y < .06) { c.setLineDash([14, 11]); c.strokeStyle = 'rgba(220,240,255,.75)'; c.lineWidth = 4; c.beginPath(); c.arc(bx, yb - r * u, r * u, 0, 7); c.stroke(); c.setLineDash([]); }
            const arrow = (ax, ay, L, cc) => { if (Math.abs(L) < 14) return; const g1 = Math.sign(L); c.fillStyle = cc; c.fillRect(ax - 9, Math.min(ay, ay - L + g1 * 34), 18, Math.max(0, Math.abs(L) - 34)); c.beginPath(); c.moveTo(ax, ay - L); c.lineTo(ax - 28, ay - L + g1 * 38); c.lineTo(ax + 28, ay - L + g1 * 38); c.fill(); }; if (con) arrow(130, by, 60 + 190 * q.f / s.d.fm, '#ff4468'); if (sp > .03) arrow(w - 130, yb - hb * u, Math.sign(q.v) * (40 + sp * 45), '#4db4ff');
            c.restore(); c.textAlign = 'left'; c.fillStyle = '#ff5a78'; c.beginPath(); c.arc(62, 66, 11, 0, 7); c.fill(); c.fillStyle = '#e6f6ff'; c.font = '700 34px system-ui,sans-serif'; c.fillText('HIGH-SPEED CAMERA', 86, 78); c.textAlign = 'center'; c.font = '700 40px system-ui,sans-serif'; const y2 = h * .74 + 100; c.fillStyle = '#ffb3c1'; c.fillText(q.f > .05 ? F(q.f, con ? 0 : 1) + ' N' : 'no push', 140, y2); c.fillStyle = '#e6f6ff'; c.fillText(F(q.t * 1000, 1) + ' ms', w / 2, y2); c.fillStyle = '#a5d6ff'; c.fillText(F(sp, 1) + ' m/s', w - 140, y2);
          });
        },
        clock: () => ({ ready: 'ready', fall: 'falling', squash: 'hitting the plate', push: 'the plate pushes it back up', rise: 'rising', top: 'highest point', flat: 'at rest' })[s.phase()],
        read() {
          const q = s.q, p = s.phase(), d = s.d, c = s.P.o === 'clay', n = BALL[s.P.o].n, w = F(BALL[s.P.o].m * G, 2), sq = q.x * 1000;
          const v = { ready: ['equation', 'Ready to drop', 'The holder keeps the ball still above the steel plate.'], fall: ['equation', 'Falling: the speed increases', `The Earth pulls the ball down with ${w} N, along its motion.`], squash: ['equation', 'Hit: slowing down and flattening', 'The plate pushes up against the motion. The speed drops and the shape changes.'], push: ['equation', 'The direction is reversed', 'The plate still pushes up, so the ball now speeds up in the new direction and gets its shape back.'], rise: ['equation', 'Rising: the speed decreases', `The Earth still pulls down with ${w} N, now against the motion.`], top: ['equation rest', 'All three effects seen', `The hit lasted ${F(d.tc * 1000, 1)} ms. It changed the speed, the direction and, for a moment, the shape.`], flat: ['equation rest', 'Stopped, and still flat', 'The push changed the speed to zero and changed the shape for good. The clay does not bounce.'] }[p];
          const done = q.hit && (c ? p === 'flat' : q.y > 0); return { r: { f: q.f > .8 ? F(q.f, 0) + ' N ↑' : p === 'flat' ? F(q.f, 1) + ' N ↑' : '0 N', v: F(Math.abs(q.v), 2) + ' m/s', d: Math.abs(q.v) < .03 ? 'not moving' : q.v < 0 ? 'down ↓' : 'up ↑', x: F(sq, 1) + ' mm' }, verdict: v, table: { head: ['', 'Just before', 'Just after'], rows: [['Speed', q.hit ? F(d.v1, 2) + ' m/s' : '–', done ? F(d.v2, 2) + ' m/s' : '–'], ['Direction', q.hit ? 'down' : '–', done ? c ? 'not moving' : 'up' : '–'], ['Shape', q.hit ? 'round' : '–', done ? c ? 'flat' : 'round again' : '–']] } };
        }
      });
      s.labels = [{ cls: 'amber', text: () => fA.visible ? `Push ${F(s.q.f, 0)} N` : wA.visible ? 'Earth’s pull' : '', at: v => fA.visible ? v.set(CX - .06, YP + .03 + .12 * s.q.f / s.d.fm, .03) : v.set(CX - .08, B[s.P.o].position.y + .07, .03), pr: 6, lift: 8 }, { cls: 'cyan', text: () => vA.visible ? 'Velocity' : '', at: v => v.set(CX + .075, B[s.P.o].position.y + (.03 + Math.abs(s.q.v) * .055), .04), pr: 5, lift: 6 }, { text: () => !s.t ? BALL[s.P.o].n : '', at: v => v.set(CX - .02, B[s.P.o].position.y - .03, .03), lift: -30, pr: 4 }, { text: () => !s.t ? 'Steel plate' : '', at: v => v.set(CX - .06, YP, .08), lift: -8, pr: 2 }, { text: () => !s.t ? 'High-speed camera' : '', at: v => v.set(CX + .3, .18, .1), lift: 8, pr: 2 }];
      return s;
    }
  });
})();

/* ===== tabs/6-challenge ===== */
/* Tab 6: a hover puck crosses a round zone. One constant thruster force acts there. Choose its direction and size to reach the goal. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, m = .25, HX = .64, HZ = .44, X0 = -.54, V0 = .4, RZ = .19, PR = .045, GX = .24, one = [1, 1, 1], ZERO = [0, 0, 0];
  const DIR = { fwd: [1, 0], bwd: [-1, 0], back: [0, -1], front: [0, 1] }, NAME = { fwd: 'to the right', bwd: 'to the left', back: 'to the back', front: 'to the front' };
  const MIS = {
    1: { n: 'Speed up', gate: 'right', q: 'Reach the right gate with at least 0.70 m/s. The puck starts with 0.40 m/s.', ok: v => v >= .7, eff: 'The force acted along the motion, so the speed increased.' },
    2: { n: 'Slow down', gate: 'right', q: 'Reach the right gate with 0.25 m/s or less. Do not turn the puck round.', ok: v => v <= .25, eff: 'The force acted against the motion, so the speed decreased.' },
    3: { n: 'Turn to the back', gate: 'back', q: 'Bend the path so that the puck leaves through the back gate.', ok: () => true, eff: 'The force acted from the side, so the direction changed.' },
    4: { n: 'Turn to the front', gate: 'front', q: 'Now bend the path so that the puck leaves through the front gate.', ok: () => true, eff: 'The force acted from the other side, so the path bent the other way.' },
    5: { n: 'Send it home', gate: 'left', q: 'Stop the puck and send it back to the gate where it started.', ok: () => true, eff: 'The force stopped the puck and then moved it back: both speed and direction changed.' }
  }, got = new Set(), FRESH = { d: null };
  /* Path from the start: straight, constant force inside the circle, straight again. */
  const run = (d, f) => { const S = [], dt = 1 / 600, a = f / m; let x = X0, z = 0, vx = 0, vz = 0, t = 0, on = 0, out = null; const D = d ? DIR[d] : [0, 0]; for (let i = 0; i < 12000; i++) { const inn = Math.hypot(x, z) < RZ; if (inn && on < 2) on = 1; else if (on === 1) on = 2; if (i % 10 === 0) S.push({ x, z, vx, vz, on: on === 1 && !!d }); if (t < .2) { t += dt; continue; } const la = vx < V0 && !on && x < X0 + .06 ? V0 * V0 / .1 : 0, ax = la || (on === 1 ? a * D[0] : 0), az = on === 1 ? a * D[1] : 0; x += vx * dt + ax * dt * dt / 2; z += vz * dt + az * dt * dt / 2; vx += ax * dt; vz += az * dt; if (la && vx > V0) vx = V0; t += dt; if (x > HX - PR) out = 'right'; else if (x < X0 - .005) out = 'left'; else if (z < -HZ + PR) out = 'back'; else if (z > HZ - PR) out = 'front'; if (out) break; } S.push({ x, z, vx, vz, on: false }); return { S, out, x, z, v: Math.hypot(vx, vz), T: (S.length - 1) / 60 }; };
  const inGate = r => r.out === 'right' ? Math.abs(r.z) < .1 : r.out === 'left' ? Math.abs(r.z) < .1 : r.out ? Math.abs(r.x - GX) < .15 : false; LAB.puckRun = run; LAB.puckWin = (i, r) => r.out === MIS[i].gate && inGate(r) && MIS[i].ok(r.v);
  LAB.tabs.push({
    nav: 'Challenge', title: 'Steer the puck', startLabel: 'Go', pips: 5, hold: 2.8,
    explain: 'The puck’s thruster works only inside the glowing circle. Choose the direction and the size of its force so that the puck reaches the green gate.',
    params: [
      { key: 'm', type: 'choice', label: 'Mission', def: 1, physical: true, options: [1, 2, 3, 4, 5].map(v => ({ v, label: String(v) })) },
      { key: 'd', type: 'choice', label: 'Direction of the force', def: 'fwd', physical: true, options: [{ v: 'fwd', label: 'Right →' }, { v: 'bwd', label: '← Left' }, { v: 'back', label: 'Back ↑' }, { v: 'front', label: 'Front ↓' }] },
      { key: 'F', type: 'range', label: 'Size of the force', min: .02, max: .24, step: .01, dec: 2, unit: 'N', def: .1, physical: true },
      { key: 'go', type: 'pad', label: 'Continue', options: [{ v: 'next', label: 'Next mission' }] }
    ],
    reads: [{ k: 'f', label: 'Force on the puck', c: 'amber' }, { k: 'v', label: 'Speed now', c: 'cyan' }, { k: 'g', label: 'Goal' }, { k: 'e', label: 'Effect so far' }],
    steps: ['Read the mission and find the green gate.', 'Choose the direction of the force.', 'Set the size of the force and press Go.', 'If the puck misses, change one setting and try again.'],
    remember: ['Along the motion: faster. Against the motion: slower.', 'From the side: the path bends towards the force.', 'The size of the force decides how large the change is.'],
    auto: [{ set: { m: 1, d: 'fwd', F: .14 }, say: 'A force along the motion: the puck speeds up.' }, { set: { m: 2, d: 'bwd', F: .04 }, say: 'A small force against the motion slows it down.' }, { set: { m: 3, d: 'back', F: .15 }, say: 'A force to the back turns it to the back gate.' }, { set: { m: 4, d: 'front', F: .04 }, say: 'Too small: the puck misses the front gate.' }, { set: { m: 4, d: 'front', F: .15 }, say: 'A larger force turns it far enough.' }, { set: { m: 5, d: 'bwd', F: .14 }, say: 'A larger force against the motion sends it back.' }],
    note: 'Simplified: no friction, and a constant force inside the circle.',
    build() {
      const { scene, root } = LAB.engine.stage(2.1), s0 = { root }, b = new K.Batch(), g = new T.Group(), Y = LAB.AIR; LAB.island(s0, 2.1, 1.25); root.add(g); LAB.airTable(root, b, HX, HZ, true);
      // four gates
      const lit = {}; for (const [k, x, z, r, w] of [['right', HX + .06, 0, 0, .2], ['left', -HX - .06, 0, 0, .2], ['back', GX, -HZ - .06, 1, .3], ['front', GX, HZ + .06, 1, .3]]) {
        const mt = new T.MeshStandardMaterial({ color: 0, emissive: 0x3a5570, emissiveIntensity: 1, roughness: .6 }); lit[k] = mt; const q = new T.Group(), qb = new K.Batch(), low = k === 'front'; q.position.set(x, 0, z); q.rotation.y = r * Math.PI / 2; const H = low ? .06 : .17;
        for (const e of [-1, 1]) { qb.add(K.rbox(.045, H + Y, .034, .01), M.shell(), [0, (H + Y) / 2 - .01, e * (w / 2 + .02)]).add(K.rbox(.06, .02, .05, .007), M.black(), [0, .012, e * (w / 2 + .02)]); for (const u of [-1, 1]) q.add(K.mesh(K.box(.004, H * .8, .012), mt, [u * .0235, Y + H * .42, e * (w / 2 + .02)], null, false)); q.add(K.mesh(K.box(.016, H * .8, .004), mt, [0, Y + H * .42, e * (w / 2 + .037)], null, false)); }
        if (!low) { qb.add(K.rbox(.05, .03, w + .08, .01), M.shell(), [0, Y + H, 0]); for (const u of [-1, 1]) q.add(K.mesh(K.box(.004, .012, w), mt, [u * .026, Y + H, 0], null, false)); q.add(K.mesh(K.box(.018, .004, w), mt, [0, Y + H + .015, 0], null, false)); } qb.build(q); g.add(q); g.add(K.mesh(r ? K.box(w, .004, .03) : K.box(.03, .004, w), mt, [r ? x : Math.sign(x) * (HX - .02), Y - .006, r ? Math.sign(z) * (HZ - .02) : 0], null, false)); }
      const ring = K.mesh(new T.TorusGeometry(RZ, .003, 8, 100).rotateX(Math.PI / 2), M.glow(0xff4a6a, 1.8), [0, Y - .004, 0], null, false), disc = LAB.zone(new T.CircleGeometry(RZ, 72).rotateX(-Math.PI / 2), 0xff4468, .2); disc.position.y = Y - .006; g.add(ring, disc);
      const mon = LAB.monitor(root, b, .34, .15, .74, .36, -.46, 640); b.build(g);
      // hover puck with a dome and four thrusters
      const pk = new T.Group(), pb = new K.Batch(); pb.add(K.lathe([[0, .002], [PR * .9, .002], [PR, .006], [PR, .016], [PR * .84, .024], [PR * .5, .028], [0, .028]], 60), M.shell(0xe6edf2)).add(new T.TorusGeometry(PR * .98, .003, 8, 60), M.black(), [0, .009, 0], [Math.PI / 2, 0, 0]).add(new T.TorusGeometry(PR * .6, .0018, 8, 60), M.cyan(2), [0, .0275, 0], [Math.PI / 2, 0, 0], one, true).add(new T.SphereGeometry(PR * .44, 32, 16, 0, K.TAU, 0, Math.PI / 2), LAB.phy('dome', { color: 0x16324c, roughness: .06, metalness: .7, clearcoat: 1 }), [0, .026, 0]);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; pb.add(K.xlathe([[0, 0], [.006, 0], [.0085, .013], [.0065, .013], [0, .004]], 20), M.steel(), [Math.cos(a) * PR * .94, .013, -Math.sin(a) * PR * .94], [0, a, 0]).add(K.rbox(.014, .012, .018, .004), M.paint(0xff9d1e), [Math.cos(a) * PR * .84, .016, -Math.sin(a) * PR * .84], [0, a, 0]); } pb.build(pk); root.add(pk);
      const jet = LAB.jet(16, .11, [.008, .012], .0018); pk.add(jet); const dots = LAB.dots(root, 80, .0085, 0x7fe0ff, .9), fA = K.vec(K.FORCE, .007), vA = K.vec(K.SPEED, .007); root.add(fA, vA);
      const s = LAB.timed({
        scene, root, mirror: s0.mirror, cull: s0.cull, res: null, passed: () => got, cam: { target: [.03, .09, .01], dir: [.05, .92, 1], w: 1.78, h: 1.05, wNarrow: 1.78, min: .35, max: 1.5, floor: .05 }, tmax: 3, M: () => MIS[s.P.m], ready: () => !!s.P.d,
        at(t) { const S = s.r.S, u = K.clamp(t * 60, 0, S.length - 1.0001), i = u | 0, a = S[i], c = S[i + 1], w = u - i; return { x: K.lerp(a.x, c.x, w), z: K.lerp(a.z, c.z, w), vx: K.lerp(a.vx, c.vx, w), vz: K.lerp(a.vz, c.vz, w), on: a.on }; },
        reset() { s.res = null; s.nudge = false; s.r = run(s.P.d, s.P.F); s.tmax = s.r.T; s.restart(); }, manual() { Object.assign(s.P, FRESH); s.reset(); }, action() { s.P.m = s.P.m % 5 + 1; Object.assign(s.P, FRESH); s.reset(); return 'stop'; }, onParam(k) { if (k === 'm') { Object.assign(s.P, FRESH); s.reset(); } },
        sync() {
          const q = s.q = s.at(s.t), D = s.P.d ? DIR[s.P.d] : [1, 0], on = q.on && !s.done; pk.position.set(q.x, Y - .006, q.z); for (const k in lit) { lit[k].emissive.setHex(k === s.M().gate ? 0x22e07a : 0x3a5570); lit[k].emissiveIntensity = k === s.M().gate ? 1.7 : .5; } disc.material.opacity = on ? .36 : .18;
          const an = Math.atan2(-D[1], D[0]) + Math.PI; jet.position.set(-D[0] * PR, .013, -D[1] * PR); jet.rotation.y = an; jet.set(s.t, on, .6 + s.P.F * 2);
          const L = []; for (let t = .2; t <= s.t + 1e-6; t += .12) { const w = s.at(t); L.push([w.x, Y - .005, w.z]); } dots.put(L); fA.visible = vA.visible = false;
          if (on) fA.put([q.x, Y + .05, q.z], [D[0], 0, D[1]], .05 + s.P.F * .8); else if (s.P.d && !s.t) fA.put([0, Y + .03, 0], [D[0], 0, D[1]], .05 + s.P.F * .8); const sp = Math.hypot(q.vx, q.vz); if (sp > .01 && !s.done) vA.put([q.x, Y + .075, q.z], [q.vx, 0, q.vz], sp * .3);
          K.say(mon, 'SPEED', F(sp, 2) + ' m/s');
        },
        clock: () => s.done ? 'finished' : !s.t ? 'ready' : 't = ' + F(s.t) + ' s',
        read() {
          const q = s.q, M1 = s.M(), sp = Math.hypot(q.vx, q.vz), an = Math.atan2(Math.abs(q.vz), q.vx) * 180 / Math.PI, G1 = { right: 'right gate', left: 'left gate', back: 'back gate', front: 'front gate' }; let v = ['equation', `Mission ${s.P.m}: ${M1.n}`, M1.q];
          if (s.nudge) v = ['equation', 'Choose a direction first', M1.q]; if (s.res) v = ['equation rest', `Mission ${s.P.m} complete`, M1.eff]; else if (s.res === false) { const r = s.r; v = ['equation', 'Not yet', r.out === M1.gate && inGate(r) ? `Right gate, but the speed was ${F(r.v, 2)} m/s. ${M1.q}` : r.out === M1.gate ? 'The puck reached the correct side but missed the gate. Change the size of the force.' : ['back', 'front'].includes(M1.gate) && s.P.d === M1.gate ? 'The path bent the correct way, but not far enough. Use a larger force.' : `The puck reached the ${r.out} side. The green gate is ${M1.gate === 'left' || M1.gate === 'right' ? 'on the ' + M1.gate : 'at the ' + M1.gate}. Think about the direction of the force.`]; }
          const e = []; if (sp > V0 + .02) e.push('faster'); if (s.t > .6 && sp < V0 - .02) e.push('slower'); if (sp > .03 && an > 90) e.push('turned back'); else if (sp > .03 && an > 2) e.push('turned by ' + F(an, 0) + '°');
          return { r: { f: q.on && !s.done ? F(s.P.F, 2) + ' N ' + NAME[s.P.d] : '0 N', v: F(sp, 2) + ' m/s', g: G1[M1.gate], e: e.join(', ') || 'none' }, verdict: v };
        }
      }, () => { s.res = null; if (s.done && s.ready()) { s.res = LAB.puckWin(s.P.m, s.r); if (s.res && LAB.app.mode === 'manual') got.add(s.P.m); } });
      const GP = { right: [HX + .06, .28, 0], left: [-HX - .06, .28, 0], back: [GX, .28, -HZ - .06], front: [GX + .27, Y, HZ + .06] };
      s.labels = [{ cls: 'amber', text: () => fA.visible ? `Force ${F(s.P.F, 2)} N` : '', at: v => { const D = DIR[s.P.d] || [0, 0], L = .05 + s.P.F * .8, p = s.t ? [s.q.x, s.q.z] : [0, 0]; v.set(p[0] + D[0] * L, Y + .06, p[1] + D[1] * L); }, pr: 6, lift: 8 }, { cls: 'cyan', text: () => vA.visible ? 'Velocity' : '', at: v => v.set(s.q.x + s.q.vx * .3, Y + .08, s.q.z + s.q.vz * .3), pr: 5, lift: 8 }, { text: 'Green gate', at: v => v.set(...GP[s.M().gate]), pr: 4, lift: 8 }, { text: () => !s.t ? 'Hover puck' : '', at: v => v.set(X0, Y + .04, 0), pr: 3 }, { text: () => !s.t && !s.P.d ? 'Force acts here' : '', at: v => v.set(0, Y, 0), pr: 2, lift: 10 }];
      return s;
    }
  });
})();

/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['effects', 'speed', 'direction', 'shape', 'impact', 'challenge'];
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

