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
  /* Wall display with balanced and unbalanced forces */
  const poster = () => K.once('poster', () => new T.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveIntensity: .78, roughness: .25, emissiveMap: K.canvasTex(2048, 900, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0, '#04172b'); s.addColorStop(1, '#0a3054'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#dff3ff'; g.font = '800 96px system-ui,sans-serif'; g.fillText('Balanced or unbalanced?', w / 2, 138);
    const arrow = (x, y, L, c, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.fillRect(0, -9, L - 40, 18); g.beginPath(); g.moveTo(L, 0); g.lineTo(L - 50, -30); g.lineTo(L - 50, 30); g.fill(); g.restore(); }, R = '#ff4d6d', B = '#4db4ff', ball = (x, y, a = 1) => { g.globalAlpha = a; g.fillStyle = '#ffc64a'; g.beginPath(); g.arc(x, y, 46, 0, 7); g.fill(); g.globalAlpha = 1; };
    ['Balanced: net force 0', 'Unbalanced: net force right', 'Same way: add the forces'].forEach((t, i) => { const x = w * (i * 2 + 1) / 6; g.strokeStyle = 'rgba(110,205,255,.6)'; g.lineWidth = 5; g.strokeRect(x - 310, 205, 620, 600); g.fillStyle = '#8fe0ff'; g.font = '700 46px system-ui,sans-serif'; g.fillText(t, x, 755); });
    const N = '#ffb52e', num = (t, x, y, c) => { g.fillStyle = c; g.font = '700 50px system-ui,sans-serif'; g.fillText(t, x, y); }; [0, 1, 2].forEach(i => { const x = w * (i * 2 + 1) / 6; ball(x, 420); if (i) { g.fillStyle = N; arrow(x - (i === 1 ? 50 : 125), 600, i === 1 ? 100 : 250, N); num(i === 1 ? '2 N' : '6 N', x, 685, N); } else num('0 N', x, 640, N); });
    const p = w / 6, q = w / 2, u = w * 5 / 6; arrow(p + 60, 420, 200, R); arrow(p - 60, 420, 200, R, Math.PI); num('5 N', p + 150, 370, R); num('5 N', p - 150, 370, R); arrow(q + 60, 420, 200, R); arrow(q - 60, 420, 130, R, Math.PI); num('5 N', q + 150, 370, R); num('3 N', q - 130, 370, R); arrow(u + 60, 385, 160, R); arrow(u + 60, 455, 100, R); num('4 N', u + 140, 335, R); num('2 N', u + 120, 530, R);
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

/* ===== models/balance rigs ===== */
/* Apparatus for this lab: net-force arrow, force scripts, maglev rail, cable winches, sleds, ducted fans and foam pads. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, one = [1, 1, 1], ZERO = [0, 0, 0], HP = Math.PI / 2;
  K.NET = 0xffa51e;
  LAB.G = 9.8;
  /* Horizontal force as text: size and direction */
  LAB.lr = (v, d = 0) => +v.toFixed(d) === 0 ? '0 N' : F(Math.abs(v), d) + ' N ' + (v > 0 ? '→' : '←');
  LAB.vecs = (root, r = .011) => { const o = { L: K.vec(K.FORCE, r), R: K.vec(K.FORCE, r), N: K.vec(K.NET, r * 1.1), V: K.vec(K.SPEED, r * .85) }; for (const k in o) root.add(o[k]); o.off = () => { for (const k of 'LRNV') o[k].visible = false; }; return o; };
  /* Value of a script [[duration, value], ...] at time t */
  LAB.script = (p, t) => { for (const [d, v] of p) { if (t < d) return v; t -= d; } return p[p.length - 1][1]; };
  /* Maglev rail along x. The sled floats above it, so there is no rubbing. Rail top at y = LAB.RAIL. */
  LAB.RAIL = .085;
  LAB.rail = (b, half, z = 0) => {
    const Y = LAB.RAIL, L = 2 * half; b.add(K.rbox(L, .03, .25, .01), M.shell(0x8d9aa8), [0, .03, z]).add(K.rbox(L, .036, .11, .008), M.black(), [0, .056, z]);
    for (const s of [-1, 1]) { b.add(K.rbox(L, .04, .034, .01), M.shell(0xdfe7ee), [0, Y - .02, z + s * .086]).add(K.box(L - .03, .005, .003), M.cyan(2), [0, Y - .02, z + s * .1035], ZERO, one, true).add(K.box(L - .03, .004, .004), M.cyan(1.3), [0, Y - .004, z + s * .0665], ZERO, one, true); }
    const n = Math.round(L / .058), q = L / n; for (let i = 0; i < n; i++) { const x = (i + .5) * q - half; b.add(K.once('coil', () => K.rbox(.04, .012, .084, .005, 1)), M.copper(), [x, .076, z]).add(K.once('coil2', () => K.rbox(.018, .015, .062, .004, 1)), M.frame(0x33404f), [x, .077, z]); }
    for (let x = -half + .12; x <= half - .1; x += (L - .24) / Math.max(2, Math.round(L / .55))) b.add(K.rbox(.06, .02, .29, .006), M.black(), [x, .01, z]);
    for (const s of [-1, 1]) b.add(K.rbox(.035, .1, .2, .01), M.shell(), [s * (half + .012), .06, z]).add(K.rbox(.014, .03, .06, .005), M.rubber(), [s * (half - .012), Y + .035, z]);
  };
  /* Cable winch with a force display. d = side of the bench (-1 left, 1 right). The cable leaves at height yc. */
  LAB.winch = (root, b, x, d, yc) => {
    b.add(K.rbox(.21, .03, .25, .01), M.black(), [x, .016, 0]).add(K.rbox(.19, .016, .23, .006), M.shell(0xcfd9e1), [x, .038, 0]);
    for (const s of [-1, 1]) b.add(K.extrude([[-.075, .04], [.075, .04], [.052, yc + .05], [.03, yc + .066], [-.03, yc + .066], [-.052, yc + .05]], .022, .004), M.shell(), [x, 0, s * .078]).add(new T.TorusGeometry(.031, .0028, 8, 40), M.cyan(1.9), [x, yc, s * .09], ZERO, one, true).add(K.zcyl(.027, .027, .01, 32), M.steel(), [x, yc, s * .09]);
    b.add(K.zcyl(.045, .045, .075, 36), M.shell(0x5a6b7e), [x, yc, -.135]).add(K.zcyl(.047, .047, .014, 36), M.paint(0xff9d1e), [x, yc, -.112]); for (let i = 0; i < 5; i++) b.add(K.zcyl(.049, .049, .004, 36), M.black(), [x, yc, -.13 - i * .009]);
    // guide with rollers and load cell
    const gx = x - d * .115; b.add(K.rbox(.05, .02, .1, .006), M.shell(0xdfe7ee), [x - d * .085, yc + .04, 0]).add(K.rbox(.05, .02, .1, .006), M.shell(0xdfe7ee), [x - d * .085, yc - .04, 0]).add(K.rbox(.03, .06, .02, .006), M.paint(0xff9d1e), [gx, yc, .034]).add(K.rbox(.03, .06, .02, .006), M.paint(0xff9d1e), [gx, yc, -.034]); for (const s of [-1, 1]) b.add(K.zcyl(.012, .012, .06, 24), M.chrome(), [gx, yc + s * .016, 0]);
    const drum = new T.Group(), db = new K.Batch(); db.add(K.zcyl(.036, .036, .13, 40), M.steel()); for (const s of [-1, 1]) db.add(K.zcyl(.05, .05, .006, 40), M.frame(0x33404f), [0, 0, s * .055]); for (let i = 0; i < 17; i++) db.add(new T.TorusGeometry(.0375, .003, 6, 36), M.metal(0x9fb0bd, .35), [0, 0, -.048 + i * .006]); for (let i = 0; i < 3; i++) { const a = i * K.TAU / 3; db.add(K.zcyl(.007, .007, .116, 12), M.gold(), [.043 * Math.cos(a), .043 * Math.sin(a), 0], ZERO, one, true); } db.build(drum); drum.position.set(x, yc, 0); root.add(drum);
    b.add(K.rbox(.2, .11, .02, .008), M.black(), [x, yc + .135, .035], [-.25, 0, 0]).add(K.rbox(.03, .05, .03, .006), M.steel(), [x, yc + .075, .02]); const sc = K.screen(.182, .092, 384); sc.position.set(x, yc + .138, .0462); sc.rotation.x = -.25; root.add(sc);
    const cab = K.link(M.metal(0xdfe8ee, .25), .0042); root.add(cab);
    return { set(px, f) { cab.put([px, yc, 0], [gx, yc, 0]); drum.rotation.z = d * (gx - px) / .0375; K.say(sc, d < 0 ? 'LEFT PULL' : 'RIGHT PULL', F(f, 0) + ' N', '#ff8aa0'); } };
  };
  /* Maglev cargo sled, centred on x = 0. Its underside is at y = 0 and the cable eyes are at height h. */
  LAB.sled = h => {
    const g = new T.Group(), b = new K.Batch(), w = M.shell(0xe6edf2);
    b.add(K.hull([[-.15, .03, .045, .008, .016, 3], [-.135, .032, .08, .02, .024, 3.4], [-.06, .034, .092, .028, .027, 3.8], [.06, .034, .092, .028, .027, 3.8], [.135, .032, .08, .02, .024, 3.4], [.15, .03, .045, .008, .016, 3]], { along: 60, round: 56 }), w).add(K.rbox(.27, .006, .15, .003, 1), M.black(), [0, .008, 0]);
    for (const s of [-1, 1]) { b.add(K.rbox(.2, .006, .004, .002, 1), M.cyan(2.2), [0, .036, s * .0925], ZERO, one, true).add(K.rbox(.21, .012, .012, .004), M.paint(0x1f74d6), [0, .052, s * .08]); for (const x of [-.085, .085]) b.add(K.rbox(.05, .012, .03, .004), M.copper(), [x, .004, s * .045]); }
    // energy core in a glass drum
    b.add(K.cyl(.058, .064, .02, 48), M.frame(0x33404f), [0, .07, 0]).add(K.cyl(.05, .05, .012, 48), M.paint(0xff9d1e), [0, .084, 0]).add(K.cyl(.054, .05, .016, 48), M.shell(0xcfd9e1), [0, .178, 0]).add(K.cyl(.03, .042, .01, 48), M.black(), [0, .19, 0]).add(new T.TorusGeometry(.048, .0024, 8, 56), M.cyan(2.2), [0, .188, 0], [HP, 0, 0], one, true); for (let i = 0; i < 4; i++) { const a = i * HP + HP / 2; b.add(K.cyl(.0042, .0042, .09, 12), M.chrome(), [.047 * Math.cos(a), .13, .047 * Math.sin(a)]); }
    b.add(K.cyl(.013, .013, .084, 28), M.glow(0x46cfff, 1.8), [0, .131, 0], ZERO, one, true); for (let i = 0; i < 4; i++) b.add(new T.TorusGeometry(.022, .0028, 8, 40), M.copper(), [0, .102 + i * .019, 0], [HP, 0, 0]); b.add(new T.CylinderGeometry(.051, .051, .084, 48, 1, true), M.glass(0xbfe8ff, .16), [0, .131, 0]);
    // towing eyes
    for (const s of [-1, 1]) b.add(K.extrude([[.06, .055], [.118, .045], [.146, h - .012], [.146, h + .012], [.128, h + .012]], .026, .003), M.frame(0x3a4656), ZERO, [0, s < 0 ? Math.PI : 0, 0]).add(new T.TorusGeometry(.0125, .0042, 10, 28), M.steel(), [s * .158, h, 0], [HP, 0, 0]);
    return b.build(g);
  };
  /* Ducted fan. It pushes its mount along +x and blows air along -x. */
  LAB.fan = (R, col = 0xff9d1e) => {
    const g = new T.Group(), b = new K.Batch(), k = R / .054, q = [k, k, k]; b.add(K.xlathe([[.046, -.02], [.052, -.022], [.056, -.012], [.054, .018], [.05, .022], [.046, .018], [.046, -.02]], 56), M.shell(0xe6edf2), ZERO, ZERO, q).add(new T.TorusGeometry(.0535, .002, 8, 60), M.cyan(1.8), ZERO, [0, HP, 0], q, true).add(K.xlathe([[0, -.018], [.011, -.016], [.012, .008], [0, .024]], 28), M.paint(col), ZERO, ZERO, q);
    for (let i = 0; i < 3; i++) { const a = i * K.TAU / 3 + HP; b.add(K.box(.004, .04, .005), M.steel(), [-.013 * k, .03 * k * Math.sin(a), .03 * k * Math.cos(a)], [HP - a, 0, 0], q); } b.build(g);
    const rot = new T.Group(); for (let i = 0; i < 7; i++) { const m = K.mesh(K.once('fan-b', () => { const e = K.rbox(.0025, .034, .016, .001, 1); e.rotateY(.6); e.translate(0, .028, 0); return e; }), M.black()); m.rotation.x = i * K.TAU / 7; rot.add(m); } rot.position.x = .008 * k; rot.scale.setScalar(k); g.add(rot);
    const jet = LAB.jet(16, .22, [R * 1.4, R * 1.4], .0014); jet.rotation.y = Math.PI; jet.position.x = -.024 * k; g.add(jet); g.set = (t, f, max) => { const on = Math.abs(f) > .01; rot.rotation.x = on ? t * (12 + 34 * Math.sqrt(Math.abs(f) / max)) : 0; jet.set(t, on, .35 + 1.3 * Math.sqrt(Math.abs(f) / max)); }; return g;
  };
  LAB.foamTex = () => K.once('foamtx2', () => K.canvasTex(512, 512, (c, w) => { c.fillStyle = '#999'; c.fillRect(0, 0, w, w); const r = K.rng(2); for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(20,20,20,${.3 + r() * .5})`; c.beginPath(); c.arc(r() * w, r() * w, 1.5 + r() * 4, 0, 7); c.fill(); } }, { data: true, repeat: [6, 6] }));
  /* Screen that compares two opposite forces and shows the net force */
  LAB.balanceScreen = (m, l, r, max, names = ['Left', 'Right']) => m.set([l, r].join(), (g, w, h) => {
    const n = r - l, c = w / 2, k = (w * .36) / max, bar = (x0, f, d, y, H, col) => { const L = f * k; if (L < 1) return; const hd = Math.min(L, H * .8); g.fillStyle = col; g.beginPath(); g.moveTo(x0, y - H / 4); g.lineTo(x0 + d * (L - hd), y - H / 4); g.lineTo(x0 + d * (L - hd), y - H / 2); g.lineTo(x0 + d * L, y); g.lineTo(x0 + d * (L - hd), y + H / 2); g.lineTo(x0 + d * (L - hd), y + H / 4); g.lineTo(x0, y + H / 4); g.fill(); };
    g.textAlign = 'center'; g.fillStyle = n ? '#ffc861' : '#6ff0a8'; g.font = `800 ${h * .15}px system-ui,sans-serif`; g.fillText(n ? 'UNBALANCED' : 'BALANCED', c, h * .19); g.strokeStyle = 'rgba(150,210,240,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(c, h * .27); g.lineTo(c, h * .92); g.stroke();
    bar(c - 6, l, -1, h * .43, h * .19, '#ff5c7c'); bar(c + 6, r, 1, h * .43, h * .19, '#ff5c7c'); g.fillStyle = '#dff3ff'; g.font = `700 ${h * .085}px system-ui,sans-serif`; g.textAlign = 'left'; g.fillText(`${names[0]} ${F(l, 0)} N`, w * .04, h * .33); g.textAlign = 'right'; g.fillText(`${names[1]} ${F(r, 0)} N`, w * .96, h * .33);
    bar(c, Math.abs(n), Math.sign(n), h * .75, h * .19, '#ffb52e'); g.textAlign = n > 0 ? 'right' : 'left'; g.fillStyle = '#ffd88a'; g.fillText(n ? 'Net ' + LAB.lr(n) : 'Net 0 N', n > 0 ? c - 18 : c + 18, h * .78);
  });
})();

/* ===== tabs/1-balanced-or-not ===== */
/* Tab 1: two winches pull a floating maglev sled in opposite directions. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, m = 8, X = .42, T0 = .7, YS = LAB.RAIL + .012, HE = .1, YC = YS + HE, SC = .02, rows = [];
  LAB.tabs.push({
    nav: 'Balanced or not', title: 'Two pulls on one sled', startLabel: 'Release the brake', hold: 2.6,
    explain: 'Forces are balanced when they cancel out: same size, opposite directions, on the same object. If they do not cancel, they are unbalanced.',
    params: [{ key: 'L', type: 'range', label: 'Pull to the left', min: 2, max: 20, step: 1, dec: 0, unit: 'N', def: 10, physical: true }, { key: 'R', type: 'range', label: 'Pull to the right', min: 2, max: 20, step: 1, dec: 0, unit: 'N', def: 10, physical: true }, { key: 'eq', type: 'pad', label: 'Quick change', options: [{ v: 'eq', label: 'Make equal' }, { v: 'sw', label: 'Swap sides' }] }],
    reads: [{ k: 'l', label: 'Pull to the left', c: 'amber' }, { k: 'r', label: 'Pull to the right', c: 'amber' }, { k: 'n', label: 'Net force', c: 'net' }, { k: 'v', label: 'Velocity of the sled', c: 'cyan' }], table: true, tableTitle: 'Your trials',
    steps: ['Set two equal pulls and release the brake.', 'Make one pull larger. Predict which way the sled will move.', 'Release the brake and check your prediction.', 'Swap the sides and try again.'],
    remember: ['Balanced forces cancel out. The net force is zero.', 'Unbalanced forces leave a net force in the direction of the larger force.', 'An object at rest stays at rest while the forces on it are balanced.'],
    auto: [{ set: { L: 10, R: 10 }, say: 'Equal and opposite pulls: the sled stays at rest.' }, { set: { L: 8, R: 12 }, say: 'The right pull is larger: the sled moves right.' }, { set: { L: 14, R: 8 }, say: 'The left pull is larger: the sled moves left.' }, { set: { L: 18, R: 18 }, say: 'Two large pulls can also balance.' }],
    note: 'Simplified: steady pulls. The sled floats on a magnetic field, so there is no rubbing.',
    build() {
      const { scene, root } = LAB.engine.stage(3), s0 = { root }, b = new K.Batch(), g = new T.Group(); LAB.island(s0, 2.7, .95, { plain: true }); root.add(g); LAB.rail(b, .84);
      const wl = LAB.winch(g, b, -1.1, -1, YC), wr = LAB.winch(g, b, 1.1, 1, YC), sled = LAB.sled(HE); g.add(sled); const mon = LAB.monitor(root, b, .74, .4, 0, .68, -.33, 900);
      // brake post with a signal lamp
      const lamp = new T.MeshStandardMaterial({ color: 0, emissive: 0xff2f55, emissiveIntensity: 2 }), jaw = new T.Group(), jb = new K.Batch(); b.add(K.rbox(.12, .05, .07, .012), M.shell(), [0, .03, .19]).add(K.rbox(.09, .014, .05, .005), M.paint(0xff9d1e), [0, .062, .19]); jb.add(K.rbox(.07, .03, .06, .008), M.frame(0x3a4656), [0, .1, .135]).add(K.rbox(.06, .03, .012, .004), M.rubber(), [0, .1, .1]).add(K.rbox(.03, .06, .03, .008), M.steel(), [0, .075, .165]).build(jaw); g.add(jaw, K.mesh(K.rbox(.07, .012, .004, .002, 1), lamp, [0, .036, .2265], null, false)); b.build(g);
      const A = LAB.vecs(root, .013), dots = LAB.dots(root, 40, .009, 0x7fe0ff, .95);
      const s = LAB.timed({
        scene, root, mirror: s0.mirror, cull: s0.cull, cam: { target: [0, .33, 0], dir: [.16, .3, 1], w: 2.68, h: 1.02, wNarrow: 2.58, min: .3, max: 1.4, floor: .08 }, tmax: 4, net: () => s.P.R - s.P.L, clear() { rows.length = 0; },
        reset() { const n = Math.abs(s.net()); s.tmax = n ? T0 + Math.sqrt(2 * X * m / n) : 4; s.logged = false; s.restart(); },
        action(k, v) { if (v === 'eq') s.P.L = s.P.R; else [s.P.L, s.P.R] = [s.P.R, s.P.L]; s.reset(); return 'stop'; },
        at(t) { const a = s.net() / m, u = Math.max(0, t - T0); return { x: a * u * u / 2, v: a * u }; },
        sync() {
          const q = s.q = s.at(s.t), hit = s.done && s.net(); if (hit) q.v = 0; s.free = s.t >= T0; sled.position.set(q.x, YS, 0); wl.set(q.x - .158, s.P.L); wr.set(q.x + .158, s.P.R); jaw.position.z = .05 * K.smooth((s.t - T0 + .25) / .25); lamp.emissive.setHex(s.free ? 0x22e07a : 0xff2f55);
          A.off(); A.L.put([q.x - .165, YC, 0], [-1, 0, 0], s.P.L * SC); A.R.put([q.x + .165, YC, 0], [1, 0, 0], s.P.R * SC); if (s.net()) A.N.put([q.x, YS + .245, 0], [Math.sign(s.net()), 0, 0], Math.max(.05, Math.abs(s.net()) * SC)); if (Math.abs(q.v) > .005) A.V.put([q.x, YS + .315, 0], [q.v, 0, 0], Math.abs(q.v) * .3);
          LAB.balanceScreen(mon, s.P.L, s.P.R, 20); const L = []; if (s.free && s.net()) for (let t = T0; t <= s.t + 1e-6; t += .2) L.push([s.at(t).x, .046, .118]); dots.put(L);
        },
        clock: () => !s.t ? 'ready' : s.done ? 'finished' : s.free ? 't = ' + F(s.t - T0) + ' s' : 'brake on',
        read() {
          const n = s.net(), to = n > 0 ? 'right' : 'left'; if (s.done && !s.logged && LAB.app.mode === 'manual') { s.logged = true; rows.unshift([`${s.P.L} N ←, ${s.P.R} N →`, LAB.lr(n), n ? 'moved ' + to : 'stayed at rest']); rows.length = Math.min(5, rows.length); }
          const v = !s.free ? [n ? 'equation' : 'equation rest', n ? 'The pulls are unbalanced' : 'The pulls are balanced', `The brake still holds the sled. ${n ? 'Predict which way it will move.' : 'What will happen when it opens?'}`] : n ? ['equation', `Unbalanced: ${s.done ? 'the sled moved' : 'speeding up'} to the ${to}`, `The pull to the ${to} is larger by ${Math.abs(n)} N. This net force ${s.done ? 'made the sled gain speed until it reached the end of the test section.' : 'makes the sled gain speed.'}`] : ['equation rest', 'Balanced: the sled stays at rest', `${s.P.L} N to the left cancels ${s.P.R} N to the right. The net force is zero.`];
          return { r: { l: s.P.L + ' N ←', r: s.P.R + ' N →', n: LAB.lr(n), v: Math.abs(s.q.v) < .005 ? '0 m/s' : F(Math.abs(s.q.v), 2) + ' m/s ' + (s.q.v > 0 ? '→' : '←') }, verdict: v, table: { head: ['Pulls', 'Net force', 'Result'], rows: rows.length ? rows : [['Run a trial in Manual mode', '–', '–']] } };
        }
      });
      s.labels = [{ cls: 'amber', text: () => s.P.L + ' N', at: v => v.set(s.q.x - .165 - s.P.L * SC * .55, YC + .02, 0), pr: 6 }, { cls: 'amber', text: () => s.P.R + ' N', at: v => v.set(s.q.x + .165 + s.P.R * SC * .55, YC + .02, 0), pr: 6 }, { cls: 'gold', text: () => s.net() ? 'Net force ' + Math.abs(s.net()) + ' N' : 'Net force 0 N', at: v => v.set(s.q.x - (Math.sign(s.net()) * .13), YS + .245, 0), pr: 7, lift: 8 }, { cls: 'cyan', text: () => A.V.visible ? 'Velocity' : '', at: v => v.set(s.q.x + Math.sign(s.q.v) * (.06 + Math.abs(s.q.v) * .3), YS + .33, 0), pr: 5, lift: 4 }, { text: () => s.t ? '' : 'Maglev sled', at: v => v.set(0, .03, .13), lift: -34, pr: 3 }, { text: () => s.t ? '' : 'Winch', at: v => v.set(1.1, .02, .13), lift: -34, pr: 2 }, { text: () => s.t ? '' : 'Winch', at: v => v.set(-1.1, .02, .13), lift: -34, pr: 2 }];
      return s;
    }
  });
})();

/* ===== tabs/2-net-force ===== */
/* Tab 2: two fans push a held block. A force sensor reads the net force, then lets the block go. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, m = 5, X = .34, T0 = 2.2, YS = LAB.RAIL + .012, YF = YS + .215, ZR = -.12, SC = .036, HP = Math.PI / 2, one = [1, 1, 1], ZERO = [0, 0, 0];
  const fm = v => LAB.lr(v);
  LAB.tabs.push({
    nav: 'Net force', title: 'Add forces along a line', startLabel: 'Release the block', hold: 2.4,
    explain: 'The net force is the single force that has the same effect as all the forces together. Add forces in the same direction. Subtract forces in opposite directions.',
    params: [{ key: 'A', type: 'range', label: 'Force of fan A', min: -10, max: 10, step: 1, def: 6, physical: true, fmt: fm }, { key: 'B', type: 'range', label: 'Force of fan B', min: -10, max: 10, step: 1, def: 4, physical: true, fmt: fm }],
    reads: [{ k: 'a', label: 'Fan A', c: 'amber' }, { k: 'b', label: 'Fan B', c: 'amber' }, { k: 'n', label: 'Net force of the fans', c: 'net' }, { k: 's', label: 'Force sensor reads' }],
    steps: ['Set both fans to push the same way. Work out the net force.', 'Read the sensor to check your answer.', 'Turn fan B round. Now subtract the smaller force.', 'Find three different ways to make the net force zero.', 'Release the block and see which way it goes.'],
    remember: ['Same direction: add the sizes.', 'Opposite directions: subtract the smaller from the larger. The net force points along the larger one.', 'If the result is zero, the forces are balanced.'],
    auto: [{ set: { A: 6, B: 4 }, say: 'Same direction: 6 N + 4 N = 10 N to the right.' }, { set: { A: 8, B: -5 }, say: 'Opposite directions: 8 N − 5 N = 3 N to the right.' }, { set: { A: 4, B: -9 }, say: 'Fan B is stronger: 9 N − 4 N = 5 N to the left.' }, { set: { A: 7, B: -7 }, say: 'Equal and opposite: the net force is zero.' }],
    note: 'Simplified: steady forces, no rubbing on the magnetic rail. The rail keeps the block facing forwards.',
    build() {
      const { scene, root } = LAB.engine.stage(2.6), s0 = { root }, b = new K.Batch(), g = new T.Group(); LAB.island(s0, 2.3, 1.15, { plain: true }); root.add(g); const rg = new T.Group(); rg.position.z = ZR; g.add(rg); LAB.rail(b, .62);
      // block
      const bl = new T.Group(), bb = new K.Batch(); bb.add(K.rbox(.2, .018, .17, .007), M.black(), [0, .01, 0]).add(K.rbox(.21, .075, .176, .018, 3), M.shell(0xe6edf2), [0, .058, 0]).add(K.rbox(.214, .012, .18, .005), M.paint(0x1f74d6), [0, .05, 0]).add(K.rbox(.12, .004, .003, .001, 1), M.cyan(2.2), [0, .075, .0885], ZERO, one, true).add(K.rbox(.17, .012, .15, .005), M.frame(0x33404f), [0, .1, 0]).add(K.rbox(.018, .036, .036, .006), M.steel(), [-.11, .058, 0]);
      for (const z of [-.075, .075]) bb.add(K.cyl(.024, .028, .016, 36), M.black(), [0, .112, z]).add(K.cyl(.0105, .0105, z < 0 ? .16 : .04, 20), M.chrome(), [0, z < 0 ? .19 : .13, z]); for (const [x, z] of [[-.08, .066], [.08, .066], [-.08, -.066], [.08, -.066]]) bb.add(K.cyl(.006, .006, .004, 6), M.steel(), [x, .107, z]); bb.build(bl); rg.add(bl);
      const fans = [.075, -.075].map((z, i) => { const f = LAB.fan(.062, i ? 0x1f74d6 : 0xff9d1e); f.position.set(0, i ? .315 : .2, z); bl.add(f); return f; }), ang = [0, 0];
      // force sensor with gripper
      b.add(K.rbox(.15, .03, .22, .01), M.black(), [-.74, .016, 0]).add(K.rbox(.13, .19, .13, .022, 3), M.shell(), [-.74, .12, 0]).add(K.xlathe([[0, 0], [.042, 0], [.046, .006], [.046, .03], [.036, .04], [0, .04]], 44), M.paint(0xff9d1e), [-.678, YS + .058, 0]).add(new T.TorusGeometry(.043, .003, 8, 48), M.cyan(2), [-.655, YS + .058, 0], [0, HP, 0], one, true); const arm = new T.Group(), ab = new K.Batch(); ab.add(K.cyl(.011, .011, .54, 28), M.chrome(), [-.27, 0, 0], [0, 0, HP]).add(K.cyl(.017, .017, .03, 28), M.black(), [-.02, 0, 0], [0, 0, HP]).build(arm); const jw = [-1, 1].map(q => { const o = K.mesh(K.rbox(.036, .014, .03, .004), M.metal(0xd8b25a, .3)); arm.add(o); return o; }); rg.add(arm);
      const ss = K.screen(.25, .125, 512); ss.position.set(-.74, .31, .012); ss.rotation.x = -.16; rg.add(ss); b.add(K.rbox(.27, .145, .02, .008), M.black(), [-.74, .308, 0], [-.16, 0, 0]).add(K.rbox(.04, .06, .03, .006), M.steel(), [-.74, .22, -.01]); b.build(rg);
      // newton ruler: arrows are placed head to tail
      const ru = new T.Group(), rb = new K.Batch(), RW = 1.7, RH = .3; ru.position.set(0, .125, .37); ru.rotation.x = -.72; rb.add(K.rbox(RW + .04, RH + .04, .018, .009), M.black(), [0, 0, -.012]).build(ru); const plate = K.screen(RW, RH, 1700, .8); plate.material = new T.MeshBasicMaterial({ map: plate.material.emissiveMap, color: 0xd8e2ea }); ru.add(plate); g.add(ru); const fb = new K.Batch(); for (const x of [-.7, .7]) fb.add(K.rbox(.05, .1, .1, .01), M.shell(0x8d9aa8), [x, .05, .33]); fb.build(g);
      const mk = c => { const v = K.vec(c, .0085); ru.add(v); return v; }, ra = mk(K.FORCE), rB = mk(K.FORCE), rn = mk(K.NET), fa = K.vec(K.FORCE, .0105), fB = K.vec(K.FORCE, .0105), nv = K.vec(K.NET, .013); rg.add(fa, fB, nv); let cap = '';
      const s = LAB.timed({
        scene, root, mirror: s0.mirror, cull: s0.cull, cam: { target: [0, .27, .08], dir: [.2, .4, 1], w: 2.0, h: 1.0, wNarrow: 1.98, min: .3, max: 1.45, floor: .05 }, tmax: 4, net: () => s.P.A + s.P.B, snap() { s.ease(9); },
        reset() { const n = Math.abs(s.net()); s.tmax = T0 + (n ? Math.sqrt(2 * X * m / n) : 1.6); s.restart(); },
        ease(dt) { let c = false; ['A', 'B'].forEach((k, i) => { const w = s.P[k] < 0 ? Math.PI : 0; if (ang[i] !== w) { ang[i] += Math.sign(w - ang[i]) * Math.min(Math.abs(w - ang[i]), dt * 9); c = true; } }); return c; },
        sync() {
          const n = s.net(), u = Math.max(0, s.t - T0), a = n / m; s.free = s.t >= T0; s.x = a * u * u / 2; s.v = s.done ? 0 : a * u; bl.position.set(s.x, YS, 0); fans.forEach((f, i) => { f.rotation.y = ang[i]; f.set(s.t, s.P[i ? 'B' : 'A'], 10); });
          const op = K.smooth((s.t - T0) / .08), rt = K.smooth((s.t - T0) / .14); arm.position.set(-.112 - rt * .39, YS + .058, 0); jw.forEach((j, i) => { j.position.set(.006, (i ? 1 : -1) * (.021 + op * .012), 0); });
          K.say(ss, 'FORCE SENSOR', s.free ? 'released' : n ? LAB.lr(n) : '0 N', '#ffc861');
          fa.put([Math.sign(s.P.A) * .035 + s.x, YS + .2, .075], [Math.sign(s.P.A) || 1, 0, 0], Math.abs(s.P.A) * SC); fB.put([Math.sign(s.P.B) * .035 + s.x, YS + .315, -.075], [Math.sign(s.P.B) || 1, 0, 0], Math.abs(s.P.B) * SC); nv.put([s.x, YS + .425, 0], [Math.sign(n) || 1, 0, 0], Math.abs(n) * SC * .8);
          ra.put([0, .062, .012], [Math.sign(s.P.A) || 1, 0, 0], Math.abs(s.P.A) * SC); rB.put([s.P.A * SC, .016, .012], [Math.sign(s.P.B) || 1, 0, 0], Math.abs(s.P.B) * SC); rn.put([0, -.036, .012], [Math.sign(n) || 1, 0, 0], Math.abs(n) * SC);
          plate.set([s.P.A, s.P.B].join(), (c, w, h) => {
            const k = SC / RW * w, X0 = w / 2, y = v => (.5 - v / RH) * h; c.textAlign = 'center'; for (let i = -20; i <= 20; i++) { const x = X0 + i * k, B = i % 5 === 0; c.strokeStyle = i ? `rgba(120,200,240,${B ? .4 : .14})` : 'rgba(230,248,255,.9)'; c.lineWidth = i ? 2 : 4; c.beginPath(); c.moveTo(x, h * .05); c.lineTo(x, h * .8); c.stroke(); if (B) { c.fillStyle = '#cfe9f8'; c.font = `700 ${h * .1}px system-ui,sans-serif`; c.fillText(F(Math.abs(i), 0) + ' N', K.clamp(x, 60, w - 60), h * .93); } }
            c.font = `700 ${h * .095}px system-ui,sans-serif`; c.textAlign = 'left'; c.fillStyle = '#ff9db0'; c.fillText('A', 16, y(.062) + 10); c.fillText('B', 16, y(.016) + 10); c.fillStyle = '#ffd88a'; c.fillText(n ? 'Net' : 'Net 0', 16, y(-.036) + 10);
          });
        },
        clock: () => s.t < T0 ? s.t ? 'held by the sensor' : 'ready' : s.done ? 'finished' : 'block released',
        read() {
          const { A, B } = s.P, n = s.net(), a = Math.abs(A), c = Math.abs(B), hi = Math.max(a, c), lo = Math.min(a, c), same = A * B > 0, to = n > 0 ? 'right' : 'left', eq = !A || !B ? `Net force = ${LAB.lr(n)}` : same ? `${a} N + ${c} N = ${LAB.lr(n)}` : `${hi} N − ${lo} N = ${LAB.lr(n)}`;
          const t = !n ? (A ? 'Same size, opposite directions: the forces are balanced.' : 'Both fans are off.') + (s.free ? ' The free block stays where it is.' : '') : (!A || !B ? 'Only one fan pushes. ' : same ? 'Both push the same way, so add. ' : 'They push opposite ways, so subtract. ') + (s.free ? `The block moves to the ${to}, along the net force.` : 'The sensor holds the block still with an equal force the other way.');
          return { r: { a: LAB.lr(A), b: LAB.lr(B), n: LAB.lr(n), s: s.free ? 'released' : LAB.lr(n) }, verdict: [n ? 'equation' : 'equation rest', eq, t] };
        }
      });
      s.labels = [{ cls: 'amber', text: () => s.P.A ? 'A ' + Math.abs(s.P.A) + ' N' : '', at: v => v.set(s.x + s.P.A * SC, YS + .2, ZR + .075), pr: 6, lift: 8 }, { cls: 'amber', text: () => s.P.B ? 'B ' + Math.abs(s.P.B) + ' N' : '', at: v => v.set(s.x + s.P.B * SC, YS + .325, ZR - .075), pr: 5, lift: 8 }, { cls: 'gold', text: () => 'Net force ' + LAB.lr(s.net()), at: v => v.set(s.x, YS + .435, ZR), pr: 7, lift: 8 }, { text: () => s.t ? '' : 'Force sensor', at: v => v.set(-.74, .38, ZR), pr: 2, lift: 8 }];
      return s;
    }
  });
})();

/* ===== tabs/3-balanced-at-rest ===== */
/* Tab 3: three objects at rest. Each has its weight balanced by an upward force. Break the balance and watch what happens. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, G = LAB.G, CX = { hang: -.74, rest: 0, float: .74 }, SC = .02, CAP = 18, HP = Math.PI / 2, one = [1, 1, 1], ZERO = [0, 0, 0];
  const RB = .055, YH = .5, FT = .12, FH = .085, BX = .11, YP = .42, RF = .065, TA = .27 * .27, Y1 = .062, LV = .2, RHO = 1000; // ball, foam top and height, box, trapdoor height, float, tank area, tank floor, water depth without the float
  const Vs = h => { h = K.clamp(h, 0, 2 * RF); return Math.PI * h * h * (3 * RF - h) / 3; };
  /* Depth of the float below the water surface when its centre is at y. The water rises as the float goes in. */
  const wet = y => { const f = h => Y1 + LV + Vs(h) / TA - (y - RF) - h; if (f(2 * RF) > 0) { const e = Y1 + LV + Vs(2 * RF) / TA; return { V: Vs(2 * RF), lev: e, h: 2 * RF }; } if (f(0) < 0) return { V: 0, lev: Y1 + LV, h: 0 }; let a = 0, b = 2 * RF; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; f(c) > 0 ? a = c : b = c; } return { V: Vs(a), lev: Y1 + LV + Vs(a) / TA, h: a }; };
  const foam = (s, v) => s <= 0 ? 0 : Math.max(0, 900 * s / (1 - Math.min(s, .07) / .078) + 22 * v);
  const REL = .3, PU = [.4, 1.2, 1.9];
  /* Fall onto the foam: y is the height of the underside */
  const fall = (W, y0) => K.once(`fall${W}|${y0}`, () => { const m = W / G, dt = 1 / 4000, S = []; let y = y0, v = 0, up = W; for (let i = 0; i <= 1.9 / dt; i++) { const t = i * dt, on = t >= REL; up = on ? foam(FT - y, -v) : W; if (i % 20 === 0) S.push({ y, v, up, on, land: on && y < FT }); if (on) { v += (up - W) / m * dt; y += v * dt; } } return S; });
  const eqY = W => { let a = Y1, b = .5; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; RHO * G * wet(c).V > W ? a = c : b = c; } return a; };
  const bob = W => K.once('bob' + W, () => { const m = W / G, dt = 1 / 2000, S = [], y0 = eqY(W), y1 = Y1 + LV + Vs(2 * RF) / TA - RF - .035; let y = y0, v = 0; for (let i = 0; i <= 6.5 / dt; i++) { const t = i * dt; let push = 0; if (t < PU[2]) y = K.lerp(y0, y1, K.smooth((t - PU[0]) / (PU[1] - PU[0]))); const w = wet(y), up = RHO * G * w.V; if (t < PU[2]) push = Math.max(0, up - W); else { const wr = w.V / Vs(2 * RF), a = (up - W - .5 * RHO * .5 * Math.PI * RF * RF * v * Math.abs(v) * wr - 5 * v * wr) / (m + .5 * RHO * w.V); v += a * dt; y += v * dt; } if (i % 10 === 0) S.push({ y, v, up, push, lev: wet(y).lev, on: t >= PU[2] }); } return S; });
  LAB.restSims = { fall, bob, eqY, wet };
  LAB.tabs.push({
    nav: 'Balanced at rest', title: 'Break the balance', hold: 2.2,
    explain: 'Many forces act on objects that are at rest. Here, the Earth pulls each object down with its weight, and an equal upward force balances it.',
    params: [{ key: 'o', type: 'choice', label: 'Object', def: 'hang', physical: true, options: [{ v: 'hang', label: 'Hanging' }, { v: 'rest', label: 'Resting' }, { v: 'float', label: 'Floating' }] }, { key: 'W', type: 'range', label: 'Weight of the object', min: 2, max: 10, step: 1, dec: 0, unit: 'N', def: 6, physical: true }],
    startLabel: 'Break the balance',
    reads: [{ k: 'w', label: 'Weight', c: 'amber' }, { k: 'u', label: 'Upward force', c: 'amber' }, { k: 'n', label: 'Net force', c: 'net' }, { k: 's', label: 'State of the object', c: 'cyan' }],
    steps: ['Choose an object. Compare the two arrows while it is at rest.', 'Change the weight. The upward force changes to match.', 'Press Break the balance and watch the net force.', 'See how the forces become balanced again at the end.'],
    remember: ['At rest does not mean “no forces”. It means the forces are balanced.', 'Weight can be balanced by a cable, a surface or a liquid.', 'Take one of the balanced forces away and the object starts to move.'],
    auto: [{ set: { o: 'hang', W: 6 }, say: 'The magnet lets go: only the weight is left.' }, { set: { o: 'rest', W: 8 }, say: 'The trapdoor opens: nothing holds the box up.' }, { set: { o: 'float', W: 4 }, say: 'Pushed under and let go: the water’s push is larger than the weight.' }],
    note: 'Falls are shown in slow motion. Arrows stop growing at 18 N. Simplified: no air resistance.',
    build() {
      const { scene, root } = LAB.engine.stage(2.8), s0 = { root }, b = new K.Batch(), g = new T.Group(); LAB.island(s0, 2.6, .95, { plain: true }); root.add(g);
      const rings = {}; for (const k in CX) { b.add(K.rbox(.6, .03, .5, .014), M.shell(0xcfd9e1), [CX[k], .015, 0]).add(K.rbox(.56, .006, .46, .003, 1), M.frame(0x33404f), [CX[k], .031, 0]); const mt = rings[k] = new T.MeshStandardMaterial({ color: 0, emissive: 0x46cfff, emissiveIntensity: 1 }); for (const z of [-.2515, .2515]) g.add(K.mesh(K.box(.52, .008, .004), mt, [CX[k], .015, z], null, false)); }
      const post = (x, z, h) => b.add(K.cyl(.022, .026, .02, 32), M.black(), [x, .044, z]).add(K.cyl(.011, .011, h, 28), M.chrome(), [x, .034 + h / 2, z]);
      // foam pads
      const fm = new T.MeshStandardMaterial({ color: 0x2d6f9f, roughness: .95, bumpMap: LAB.foamTex(), bumpScale: .003 }), pads = [CX.hang, CX.rest].map(x => { const o = new T.Group(); o.position.set(x, FT - FH, 0); o.add(K.mesh(K.rbox(.27, FH, .25, .016, 3), fm, [0, FH / 2, 0])); g.add(o); return o; });
      // 1 hanging ball: gantry, winch head, electromagnet
      const h = CX.hang; for (const x of [-.2, .2]) { post(h + x, -.12, .8); b.add(K.cyl(.017, .017, .016, 28), M.paint(0xff9d1e), [h + x, .6, -.12]); } b.add(K.rbox(.47, .05, .07, .016), M.shell(), [h, .85, -.12]).add(K.rbox(.08, .055, .2, .016), M.shell(0xe4e9ee), [h, .85, -.05]).add(K.box(.36, .005, .003), M.cyan(1.9), [h, .85, -.0835], ZERO, one, true).add(K.cyl(.02, .024, .03, 32), M.black(), [h, .81, 0]).add(K.cyl(.0032, .0032, .19, 10), M.steel(), [h, .705, 0]).add(K.lathe([[0, 0], [.03, 0], [.032, .004], [.032, .034], [.02, .044], [.008, .052], [0, .052]], 40), M.shell(0x5a6b7e), [h, YH + RB + .012, 0]); for (let i = 0; i < 5; i++) b.add(new T.TorusGeometry(.0325, .0026, 8, 40), M.copper(), [h, YH + RB + .02 + i * .0052, 0], [HP, 0, 0]);
      const mag = new T.MeshStandardMaterial({ color: 0, emissive: 0x22e07a, emissiveIntensity: 2 }); g.add(K.mesh(new T.TorusGeometry(.0225, .003, 8, 36), mag, [h, YH + RB + .053, 0], [HP, 0, 0], false));
      const ball = new T.Group(), bb = new K.Batch(); bb.add(new T.SphereGeometry(RB, 48, 32), M.metal(0xe9eef2, .3)).add(new T.TorusGeometry(RB + .0002, .0028, 10, 64), M.cyan(1.8), ZERO, [HP, 0, 0], one, true).add(K.cyl(.02, .024, .014, 32), M.black(), [0, RB + .003, 0]); for (const q of [-1, 1]) bb.add(new T.TorusGeometry(RB * .82, .0014, 8, 56), M.black(), [0, q * RB * .56, 0], [HP, 0, 0]); bb.build(ball); g.add(ball);
      // 2 box on a trapdoor
      const r = CX.rest; for (const x of [-.17, .17]) for (const z of [-.11, .11]) post(r + x, z, .39); for (const z of [-.11, .11]) b.add(K.rbox(.4, .026, .03, .008), M.shell(), [r, YP - .013, z]).add(K.box(.3, .004, .002), M.cyan(1.8), [r, YP - .013, z + Math.sign(z) * .0155], ZERO, one, true); for (const x of [-.155, .155]) b.add(K.rbox(.05, .026, .2, .008), M.shell(0x8d9aa8), [r + x, YP - .013, 0]);
      const doors = [-1, 1].map(q => { const o = new T.Group(), d = new K.Batch(); d.add(K.rbox(.125, .012, .186, .004), M.steel(), [-q * .0635, -.006, 0]).add(K.rbox(.09, .004, .02, .001, 1), M.gold(1), [-q * .0635, -.013, 0], ZERO, one, true).add(K.zcyl(.007, .007, .19, 16), M.black(), [0, -.006, 0]).build(o); o.position.set(r + q * .1275, YP, 0); g.add(o); return o; });
      const box = new T.Group(), xb = new K.Batch(); xb.add(K.rbox(BX, BX, BX, .012, 3), M.shell(0xe6edf2), [0, BX / 2, 0]).add(K.rbox(BX + .003, .016, BX + .003, .005), M.paint(0xff9d1e), [0, .03, 0]).add(K.rbox(.05, .03, .004, .002, 1), M.black(), [0, .07, BX / 2]).add(K.box(.036, .016, .002), M.cyan(1.6), [0, .07, BX / 2 + .0025], ZERO, one, true); for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [.012, BX - .012]) xb.add(K.rbox(.024, .024, .024, .006, 1), M.frame(0x3a4656), [x * (BX / 2 - .01), y, z * (BX / 2 - .01)]); xb.build(box); g.add(box);
      // 3 float in a water tank with a push rod
      const f = CX.float, W2 = .27; b.add(K.rbox(.31, .028, .31, .008), M.black(), [f, .048, 0]); for (const [x, z, w, d] of [[0, W2 / 2 + .003, W2 + .012, .006], [0, -W2 / 2 - .003, W2 + .012, .006], [W2 / 2 + .003, 0, .006, W2], [-W2 / 2 - .003, 0, .006, W2]]) b.add(K.box(w, .36, d), M.glass(0xd6eef8, .13), [f + x, Y1 + .18, z]); for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(K.rbox(.01, .365, .01, .003, 1), M.steel(), [f + x * (W2 / 2 + .003), Y1 + .18, z * (W2 / 2 + .003)]); for (const z of [-1, 1]) b.add(K.rbox(.29, .01, .012, .003, 1), M.steel(), [f, Y1 + .362, z * (W2 / 2 + .003)]);
      post(f - .19, -.18, .8); post(f + .19, -.18, .8); b.add(K.rbox(.45, .05, .07, .016), M.shell(), [f, .85, -.18]).add(K.rbox(.08, .055, .25, .016), M.shell(0xe4e9ee), [f, .85, -.08]).add(K.cyl(.024, .024, .12, 32), M.shell(0x5a6b7e), [f, .8, 0]).add(K.cyl(.026, .026, .014, 32), M.paint(0xff9d1e), [f, .745, 0]).add(K.box(.36, .005, .003), M.cyan(1.9), [f, .85, -.1435], ZERO, one, true);
      const water = K.mesh(K.box(W2 - .001, 1, W2 - .001), new T.MeshPhysicalMaterial({ color: 0x2f9fd8, roughness: .05, transparent: true, opacity: .34, clearcoat: 1, depthWrite: false, envMapIntensity: 1.2 }), null, null, false), surf = K.mesh(new T.PlaneGeometry(W2 - .002, W2 - .002).rotateX(-HP), new T.MeshPhysicalMaterial({ color: 0x9fe0ff, roughness: .04, transparent: true, opacity: .3, clearcoat: 1, depthWrite: false }), null, null, false); water.renderOrder = 1; surf.renderOrder = 2; g.add(water, surf);
      const flo = new T.Group(), lb = new K.Batch(); lb.add(new T.SphereGeometry(RF, 48, 32), M.paint(0xff7a1e)).add(K.lathe([[RF * .985, -.012], [RF + .0012, -.008], [RF + .0012, .008], [RF * .985, .012]], 64), M.shell(0xf2f6f9)).add(K.cyl(.018, .026, .012, 32), M.black(), [0, RF - .003, 0]).build(flo); g.add(flo); const rod = new T.Group(), rb = new K.Batch(); rb.add(K.cyl(.007, .007, .5, 20), M.chrome(), [0, .265, 0]).add(K.cyl(.022, .022, .012, 32), M.rubber(), [0, .006, 0]).build(rod); g.add(rod); b.build(g);
      const aw = K.vec(K.FORCE, .0115), au = K.vec(K.FORCE, .0115), ap = K.vec(K.FORCE, .0075), an = K.vec(K.NET, .0105), av = K.vec(K.SPEED, .008); root.add(aw, au, ap, an, av); const len = v => Math.min(CAP, v) * SC;
      const s = LAB.timed({
        scene, root, mirror: s0.mirror, cull: s0.cull, cam: { target: [0, .43, 0], dir: [.05, .2, 1], w: 2.32, h: 1.02, wNarrow: 2.24, min: .28, max: 1.45, floor: .08 }, tmax: 1.8, rate: () => s.P.o === 'float' ? .8 : .3,
        reset() { s.tmax = s.P.o === 'float' ? 6.2 : 1.6; s.restart(); }, idx(S, r, t) { return S[Math.min(S.length - 1, Math.round(t * r))]; },
        sync() {
          const { o, W } = s.P, t = o => o === s.P.o ? s.t : 0, w = k => k === o ? W : 6; for (const k in rings) rings[k].emissiveIntensity = k === o ? 2.4 : .25;
          const a = s.idx(fall(w('hang'), YH - RB), 200, t('hang')), c = s.idx(fall(w('rest'), YP), 200, t('rest')), d = s.idx(bob(w('float')), 200, t('float')); ball.position.set(CX.hang, a.y + RB, 0); box.position.set(CX.rest, c.y, 0); flo.position.set(CX.float, d.y, 0); [a, c].forEach((q, i) => { pads[i].scale.y = Math.max(.1, 1 - Math.max(0, FT - q.y) / FH); });
          mag.emissive.setHex(a.on ? 0xff2f55 : 0x22e07a); const op = K.clamp((t('rest') - REL) / .045, 0, 1); doors.forEach((q, i) => { q.rotation.z = (i ? 1 : -1) * op * 1.62; }); water.scale.y = d.lev - Y1; water.position.set(CX.float, (d.lev + Y1) / 2, 0); surf.position.set(CX.float, d.lev + .0006, 0);
          const tf = t('float'), top = .68, y0 = eqY(w('float')) + RF + .008; rod.position.set(CX.float, tf < PU[0] ? K.lerp(top, y0, K.smooth(tf / PU[0])) : tf < PU[2] ? d.y + RF + .008 : K.lerp(s.idx(bob(w('float')), 200, PU[2]).y + RF + .008, top, K.smooth((tf - PU[2]) / .12)), 0);
          const q = s.q = { hang: a, rest: c, float: d }[o], x = CX[o], cy = o === 'float' ? d.y : o === 'hang' ? a.y + RB : c.y + BX / 2, z = .155; /* drawn just in front of the pad and the tank */ q.p = q.push || 0; s.net = Math.abs(q.up - W - q.p) < .06 ? 0 : q.up - W - q.p; s.c = [x, cy, z];
          aw.put([x, cy, z], [0, -1, 0], len(W)); au.put([x, cy, z], [0, 1, 0], q.up > .06 ? len(q.up) : 0); ap.put([x + .05, cy + RF + .008 + len(q.p), z], [0, -1, 0], q.p > .06 ? len(q.p) : 0); an.put([x + .13, cy, z], [0, Math.sign(s.net) || 1, 0], len(Math.abs(s.net))); av.put([x - .13, cy, z], [0, Math.sign(q.v) || 1, 0], Math.abs(q.v) > .02 ? Math.min(.24, Math.abs(q.v) * .11) : 0);
        },
        clock: () => !s.t ? 'ready' : s.done ? 'finished' : s.P.o === 'float' ? s.t < PU[0] ? 'floating' : s.t < PU[2] ? 'pushed under' : 'released' : s.t < REL ? 'held up' : 'slow motion',
        read() {
          const { o, W } = s.P, q = s.q, n = s.net, by = { hang: q.land ? 'foam' : 'cable', rest: q.land ? 'foam' : 'surface', float: 'water' }[o], st = Math.abs(q.v) < .02 ? 'at rest' : (q.v > 0 ? 'moving up' : 'moving down'); let v;
          if (!n) v = ['equation rest', 'Balanced: net force 0 N', q.p > .06 ? `Three forces balance here: the water pushes up, while the rod and the weight act down.` : q.on ? `The ${by} now supports the object. The forces are balanced again.` : { hang: 'The cable and its magnet pull up as hard as the Earth pulls down.', rest: 'The surface pushes up as hard as the Earth pulls down.', float: 'The water pushes up as hard as the Earth pulls down.' }[o]];
          else if (o === 'float') v = ['equation', 'Unbalanced: net force ' + (n > 0 ? 'up' : 'down'), n > 0 ? 'The upward push of the water is larger than the weight.' : 'The weight is now larger than the upward push of the water.']; else v = ['equation', 'Unbalanced: net force ' + (n > 0 ? 'up' : 'down'), n < 0 ? (q.land ? 'The weight is larger than the push of the foam.' : 'The upward force is gone. The weight alone makes the object fall faster and faster.') : 'The foam pushes up harder than the weight. This slows the object to a stop.'];
          return { r: { w: W + ' N ↓', u: q.up > .06 ? F(q.up, Math.abs(q.up - Math.round(q.up)) < .06 ? 0 : 1) + ' N ↑' + (q.up > .06 ? ` (${by})` : '') : '0 N', n: n ? F(Math.abs(n), Math.abs(n - Math.round(n)) < .05 ? 0 : 1) + ' N ' + (n > 0 ? '↑' : '↓') : '0 N', s: st }, verdict: v };
        }
      });
      const up = { hang: 'Cable', rest: 'Surface', float: 'Water' }; s.labels = [{ cls: 'amber', text: () => 'Weight', at: v => v.set(s.c[0], s.c[1] - len(s.P.W) * .8, s.c[2]), pr: 6, lift: -20 }, { cls: 'amber', text: () => s.q.up > .06 ? (s.q.land ? 'Foam' : up[s.P.o]) + ' force' : '', at: v => v.set(s.c[0], s.c[1] + len(s.q.up), s.c[2]), pr: 7, lift: 6 }, { cls: 'gold', text: () => s.net ? 'Net force' : '', at: v => v.set(s.c[0] + .13, s.c[1] + Math.max(0, Math.sign(s.net) * len(Math.abs(s.net))), s.c[2]), pr: 5, lift: 8 }, { cls: 'cyan', text: () => av.visible ? 'Velocity' : '', at: v => v.set(s.c[0] - .13, s.c[1] + Math.max(0, s.q.v * .11), s.c[2]), pr: 4, lift: 8 }, { cls: 'amber', text: () => ap.visible ? 'Rod' : '', at: v => v.set(s.c[0] + .05, s.c[1] + RF + len(s.q.p), s.c[2]), pr: 5, lift: 4 },
        { text: 'Hanging', at: v => v.set(CX.hang, .03, .26), lift: -30, pr: 3 }, { text: 'Resting', at: v => v.set(CX.rest, .03, .26), lift: -30, pr: 3 }, { text: 'Floating', at: v => v.set(CX.float, .03, .26), lift: -30, pr: 3 }];
      return s;
    }
  });
})();

/* ===== tabs/4-balanced-while-moving ===== */
/* Tab 4: a hover drone. Balanced forces keep its velocity the same, at rest or in motion. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, W = 5, m = W / LAB.G, YP = .22, TOP = 1.2, ZS = 1.35, SC = .05, HP = Math.PI / 2, one = [1, 1, 1], ZERO = [0, 0, 0];
  const PROG = { rise: { y: 0, p: [[.7, 5], [.9, 5.3], [.8, 5], [.9, 4.7], [1.4, 5]] }, up: { y: 0, p: [[.6, 5], [9, 5.3]] }, down: { y: .95, p: [[.7, 5], [.8, 4.7], [1.1, 5], [.8, 5.3], [1.2, 5]] } };
  LAB.tabs.push({
    nav: 'Balanced in motion', title: 'Steady flight', startLabel: 'Fly', hold: 2,
    explain: 'Balanced forces do not always mean “at rest”. A moving object with balanced forces keeps moving at the same speed in the same direction.',
    params: [{ key: 'T', type: 'range', label: 'Thrust of the rotors', min: 4.5, max: 5.5, step: .1, dec: 1, unit: 'N', def: 5.2 }, { key: 'q', type: 'pad', label: 'Flight controls', options: [{ v: 'match', label: 'Match the weight (5.0 N)' }] }],
    reads: [{ k: 't', label: 'Thrust (up)', c: 'amber' }, { k: 'w', label: 'Weight (down)', c: 'amber' }, { k: 'n', label: 'Net force', c: 'net' }, { k: 'v', label: 'Velocity', c: 'cyan' }],
    steps: ['Set the thrust to 5.2 N and press Fly.', 'While the drone rises, press Match the weight. Watch its velocity.', 'Lower the thrust a little to slow the drone, then match again to hover.', 'Try to come down at a steady speed.'],
    remember: ['Balanced forces: the velocity stays the same. The object may be at rest or moving steadily.', 'Unbalanced forces: the velocity changes.', 'No net force is needed to keep an object moving steadily.'],
    auto: [{ set: { prog: 'rise' }, say: 'More thrust to start, then balanced: it rises steadily.' }, { set: { prog: 'up' }, say: 'Thrust stays larger than weight: it keeps getting faster.' }, { set: { prog: 'down' }, say: 'Balanced again on the way down: a steady descent.' }],
    note: 'Marks every 0.2 s. Simplified: at these low speeds, air resistance is left out.',
    build() {
      const { scene, root } = LAB.engine.stage(2.6), s0 = { root }, b = new K.Batch(), g = new T.Group(); LAB.island(s0, 2.3, 1.05, { plain: true }); root.add(g); const P = .33;
      // flight frame
      b.add(K.rbox(.84, .035, .84, .016), M.shell(0xcfd9e1), [0, .018, 0]).add(K.rbox(.8, .006, .8, .003, 1), M.frame(0x33404f), [0, .037, 0]); for (const z of [-1, 1]) b.add(K.box(.76, .006, .003), M.cyan(2), [0, .018, z * .4215], ZERO, one, true); for (const x of [-1, 1]) for (const z of [-1, 1]) { b.add(K.cyl(.028, .032, .03, 32), M.black(), [x * P, .052, z * P]).add(K.cyl(.0115, .0115, 1.4, 24), M.steel(), [x * P, .75, z * P]).add(K.cyl(.017, .017, .03, 24), M.paint(0xff9d1e), [x * P, 1.36, z * P]); for (const y of [.5, 1.0]) b.add(new T.TorusGeometry(.0125, .003, 8, 24), M.cyan(1.8), [x * P, y, z * P], [HP, 0, 0], one, true); }
      for (const z of [-1, 1]) b.add(K.rbox(2 * P + .05, .034, .03, .01), M.shell(), [0, 1.45, z * P]); for (const x of [-1, 1]) b.add(K.rbox(.03, .034, 2 * P, .01), M.shell(), [x * P, 1.45, 0]).add(K.box(.003, .005, 2 * P - .06), M.white(2), [x * (P - .0165), 1.445, 0], ZERO, one, true); b.add(K.zcyl(.008, .008, .03, 16), M.glow(0xff3355, 2), [-P, TOP + .13, P - .02], ZERO, one, true).add(K.zcyl(.008, .008, .03, 16), M.glow(0xff3355, 2), [P, TOP + .13, P - .02], ZERO, one, true);
      // landing pad
      b.add(K.lathe([[0, .04], [.12, .04], [.1, .07], [.055, .1], [.05, YP - .05], [.075, YP - .03], [.15, YP - .022], [.155, YP - .006], [.15, YP - .001], [0, YP - .001]], 64), M.shell(0xb9c6d1)).add(new T.TorusGeometry(.13, .003, 8, 72), M.cyan(2.2), [0, YP, 0], [HP, 0, 0], one, true).add(new T.TorusGeometry(.152, .003, 8, 72), M.gold(1.2), [0, YP - .014, 0], [HP, 0, 0], one, true); g.add(K.mesh(new T.CircleGeometry(.122, 56).rotateX(-HP), new T.MeshStandardMaterial({ roughness: .5, map: K.canvasTex(512, 512, (c, w) => { c.fillStyle = '#23303d'; c.fillRect(0, 0, w, w); c.strokeStyle = '#ffb52e'; c.lineWidth = 16; c.beginPath(); c.arc(w / 2, w / 2, w * .36, 0, 7); c.stroke(); c.fillStyle = '#eaf6ff'; c.font = '800 230px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('H', w / 2, w / 2 + 12); }) }), [0, YP + .0006, 0], null, false));
      // height scale: 0 at the landing pad
      const HS = 1.05; g.add(K.mesh(new T.PlaneGeometry(.075, HS), new T.MeshStandardMaterial({ roughness: .5, emissive: 0xffffff, emissiveIntensity: .12, map: K.canvasTex(128, 2048, (c, w, h) => { c.fillStyle = '#e9f0f5'; c.fillRect(0, 0, w, h); c.fillStyle = '#0c2340'; c.textBaseline = 'middle'; for (let i = 0; i <= 100; i += 2) { const y = h * (1 - (i / 100 + .02) / HS), B = i % 10 === 0; c.fillRect(0, y - 2, B ? 46 : 22, 4); if (B) { c.font = `700 ${i % 50 ? 34 : 42}px system-ui,sans-serif`; c.fillText((i / 100).toFixed(1), 58, y); } } }) }), [-.25, YP - .02 + HS / 2, -.33 + .02], null, false)); b.add(K.rbox(.09, HS + .02, .01, .004, 1), M.black(), [-.25, YP - .02 + HS / 2, -.33 + .012]);
      const marks = new T.InstancedMesh(K.box(.05, .006, .004), new T.MeshBasicMaterial({ color: 0x35c8ff }), 70), mo = new T.Object3D(); marks.frustumCulled = false; g.add(marks);
      const mon = LAB.monitor(root, b, .66, .48, .8, .66, -.1, 860); b.build(g);
      // drone
      const dr = new T.Group(), d = new K.Batch(), H = .055, CY = H * ZS, A = .098, w = M.shell(0xe9eff4), rot = [];
      d.add(K.hull([[-.075, H, .012, .008, .008, 2.4], [-.055, H, .036, .02, .017, 2.6], [0, H + .002, .046, .028, .021, 2.8], [.055, H, .036, .02, .017, 2.6], [.075, H, .012, .008, .008, 2.4]], { along: 50, round: 48 }), w, ZERO, [0, -HP, 0]).add(new T.SphereGeometry(.021, 32, 20), LAB.phy('dr-eye', { color: 0x071828, roughness: .05, metalness: .5, clearcoat: 1 }), [0, H - .002, .066]).add(new T.TorusGeometry(.0205, .0026, 10, 40), M.cyan(2.4), [0, H - .002, .073], ZERO, one, true).add(K.cyl(.02, .024, .008, 36), M.paint(0xff9d1e), [0, H + .029, 0]).add(K.cyl(.012, .012, .003, 28), M.cyan(2), [0, H + .0345, 0], ZERO, one, true);
      for (const x of [-1, 1]) for (const z of [-1, 1]) { K.rod(d, M.frame(0x3a4656), [x * .025, H, z * .025], [x * A, H + .006, z * A], .0075, 14); d.add(new T.TorusGeometry(.07, .0052, 12, 64), w, [x * A, H + .018, z * A], [HP, 0, 0], [1, 1, 1.9]).add(new T.TorusGeometry(.0745, .0016, 8, 64), M.cyan(1.8), [x * A, H + .018, z * A], [HP, 0, 0], one, true).add(K.cyl(.0135, .0115, .024, 28), M.black(), [x * A, H + .008, z * A]); for (let i = 0; i < 3; i++) { const a = i * K.TAU / 3 + x * z; K.rod(d, M.black(), [x * A, H, z * A], [x * A + .068 * Math.cos(a), H + .01, z * A + .068 * Math.sin(a)], .0022, 6); }
        const o = new T.Group(); for (let i = 0; i < 2; i++) { const bl = K.mesh(K.once('dr-bl', () => { const e = K.rbox(.06, .0016, .014, .0007, 1); e.rotateX(.3); e.translate(.034, 0, 0); return e; }), M.black()); bl.rotation.y = i * Math.PI; o.add(bl); } const disc = K.mesh(new T.CircleGeometry(.064, 40).rotateX(-HP), new T.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: .13, depthWrite: false, side: T.DoubleSide }), [0, .001, 0], null, false); disc.receiveShadow = false; o.add(disc, K.mesh(K.cyl(.007, .009, .01, 20), M.paint(0xff9d1e), [0, .003, 0])); o.position.set(x * A, H + .024, z * A); o.userData = { d: x * z, disc }; dr.add(o); rot.push(o); }
      for (const x of [-1, 1]) { d.add(K.tube([[x * .055, .0042, -.07], [x * .055, .0042, .07]], .0042, 8, 10), M.rubber()); for (const z of [-.04, .04]) K.rod(d, M.steel(), [x * .055, .006, z], [x * .028, H - .008, z * .7], .0028, 8); } d.build(dr); dr.scale.setScalar(ZS); g.add(dr);
      const wash = [-1, 1].flatMap(x => [-1, 1].map(z => { const j = LAB.jet(7, .2, [.09, .09], .0011, 5 + x + 2 * z); j.rotation.z = -HP; j.position.set(x * A, H - .01, z * A); dr.add(j); return j; }));
      const at = K.vec(K.FORCE, .0095), aw = K.vec(K.FORCE, .0095), ap = K.vec(K.FORCE, .008), av = K.vec(K.SPEED, .0085), an = K.vec(K.NET, .0095); root.add(at, aw, ap, av, an);
      const s = {
        scene, root, mirror: s0.mirror, cull: s0.cull, cam: { target: [.22, .7, 0], dir: [.12, .3, 1], w: 1.75, h: 1.45, wNarrow: 1.66, min: .3, max: 1.4, floor: .1, pan: .6 }, t: 0, done: false, tmax: 0, rate: () => .8,
        reset() { const q = LAB.app.mode === 'auto' && PROG[s.P.prog]; s.prog = q || null; s.t = 0; s.done = false; s.y = q ? q.y : 0; s.v = 0; s.top = false; s.hist = []; s.mk = [s.y]; if (q) s.P.T = q.p[0][1]; s.f = s.P.T; s.log(); },
        manual() { s.P.prog = null; s.P.T = 5.2; s.reset(); }, action() { s.P.T = 5; if (s.done) s.reset(); }, onParam() { if (s.done) s.reset(); if (!s.t) s.f = s.P.T; }, log() { s.hist.push([s.t, s.v]); },
        net() { const n = +(s.f - W).toFixed(3); s.pad = s.y <= 0 && n < 0 ? -n : 0; return n + s.pad; },
        step(dt) { // steady thrust during each small step, so the motion is exact
          let h = dt; while (h > 1e-9 && !s.done) { const e = Math.min(h, 1 / 240); h -= e; if (s.prog) s.P.T = LAB.script(s.prog.p, s.t); s.f = s.P.T; const a = s.net() / m; s.y += s.v * e + a * e * e / 2; s.v += a * e; if (Math.abs(s.v) < .004 && !s.net()) s.v = 0; if (s.y < 0 || (s.y === 0 && s.v < 0)) { s.y = 0; s.v = 0; } s.t += e; if (Math.floor(s.t / .2 + 1e-6) >= s.mk.length) s.mk.push(s.y); if (s.y >= TOP - YP) { s.y = TOP - YP; s.top = s.done = true; } if (s.prog && s.t >= s.prog.p.reduce((q, z) => q + z[0], 0)) s.done = true; }
          s.log(); if (s.hist.length > 1200) s.hist.shift(); if (s.mk.length > 66 && !s.off) s.off = 0;
        },
        sync() {
          const y = YP + s.y, n = s.net(), x = 0, z = .24, c = y + CY; dr.position.set(0, y, 0); rot.forEach(o => { o.rotation.y = o.userData.d * s.t * 47 * Math.sqrt(s.f / 5); }); wash.forEach(j => j.set(s.t, s.t > 0, .5 + (s.f - 4) * .7));
          at.put([x, c, z], [0, 1, 0], s.f * SC); aw.put([x, c, z], [0, -1, 0], W * SC); ap.put([x - .06, YP + .01, z - .03], [0, 1, 0], s.pad * SC); an.put([x + .27, c, z], [0, Math.sign(n) || 1, 0], n ? Math.max(.055, Math.abs(n) * .22) : 0); av.put([x - .22, c, z], [0, Math.sign(s.v) || 1, 0], Math.abs(s.v) > .01 && !s.done ? Math.max(.05, Math.abs(s.v) * .26) : 0);
          const k = s.mk.slice(-68); marks.count = k.length; k.forEach((q, i) => { mo.position.set(-.185, YP + q, -.3); mo.updateMatrix(); marks.setMatrixAt(i, mo.matrix); }); marks.instanceMatrix.needsUpdate = true;
          mon.set(s.t.toFixed(2) + s.f, (q, w, h) => {
            const span = 6, t0 = Math.max(0, s.t - span), L = 104, R = w - 28, U = 92, B = h - 66, X = t => L + (R - L) * (t - t0) / span, Y = v => (U + B) / 2 - K.clamp(v, -1.1, 1.1) / 1.1 * (B - U) / 2; q.strokeStyle = 'rgba(120,200,240,.25)'; q.lineWidth = 2; for (const v of [-1, -.5, 0, .5, 1]) { q.strokeStyle = v ? 'rgba(120,200,240,.22)' : 'rgba(210,240,255,.7)'; q.beginPath(); q.moveTo(L, Y(v)); q.lineTo(R, Y(v)); q.stroke(); q.fillStyle = '#a9c8dc'; q.font = '600 29px system-ui,sans-serif'; q.textAlign = 'right'; q.fillText(F(v, 1), L - 14, Y(v) + 10); }
            q.textAlign = 'left'; q.fillStyle = '#dff3ff'; q.font = '700 36px system-ui,sans-serif'; q.fillText('Velocity (m/s), + is up', 34, 54); q.textAlign = 'right'; q.fillStyle = '#a9c8dc'; q.font = '600 28px system-ui,sans-serif'; q.fillText('time', R, h - 20); q.strokeStyle = '#54c8ff'; q.lineWidth = 8; q.lineJoin = 'round'; q.beginPath(); let e = null; for (const p of s.hist) if (p[0] >= t0) { q.lineTo(X(p[0]), Y(p[1])); e = p; } q.stroke(); if (e) { q.fillStyle = '#fff'; q.beginPath(); q.arc(X(e[0]), Y(e[1]), 10, 0, 7); q.fill(); }
          });
        },
        clock: () => !s.t ? 'ready' : s.top ? 'top sensor reached' : s.done ? 'finished' : 't = ' + F(s.t) + ' s',
        read() {
          const n = s.net(), mv = Math.abs(s.v) > .01, dir = s.v > 0 ? 'up' : 'down'; let v;
          if (s.top) v = [n ? 'equation' : 'equation rest', 'The top sensor stopped the flight', n > 0 ? 'The thrust was larger than the weight, so the drone was still getting faster.' : 'Press Run again. Lower the thrust earlier to slow the drone.'];
          else if (!n) v = mv ? ['equation rest', `Balanced: steady ${s.v > 0 ? 'climb' : 'descent'}`, `The net force is zero, so the drone keeps moving ${dir} at ${F(Math.abs(s.v), 2)} m/s.`] : ['equation rest', 'Balanced: at rest', s.pad ? 'Thrust and the push of the pad together balance the weight.' : s.y > 0 ? 'The thrust equals the weight. The drone hovers.' : 'The thrust equals the weight. The drone stays where it is.'];
          else v = ['equation', `Unbalanced: ${mv && Math.sign(s.v) !== Math.sign(n) ? 'slowing down' : 'speeding up'}`, `The net force points ${n > 0 ? 'up' : 'down'}, so the velocity is changing.`];
          return { r: { t: F(s.f, 1) + ' N ↑', w: F(W, 1) + ' N ↓', n: n ? F(Math.abs(n), 1) + ' N ' + (n > 0 ? '↑' : '↓') : '0 N', v: mv ? F(Math.abs(s.v), 2) + ' m/s ' + (s.v > 0 ? '↑' : '↓') : '0 m/s' }, verdict: v };
        }
      };
      s.labels = [{ cls: 'amber', text: () => `Thrust ${F(s.f, 1)} N`, at: v => v.set(0, YP + s.y + CY + s.f * SC, .2), pr: 7, lift: 6 }, { cls: 'amber', text: () => `Weight ${F(W, 1)} N`, at: v => v.set(0, YP + s.y + CY - W * SC, .2), pr: 6, lift: -28 }, { cls: 'gold', text: () => an.visible ? 'Net force' : '', at: v => v.set(.27, YP + s.y + CY + (s.net() > 0 ? Math.max(.055, s.net() * .22) : 0), .2), pr: 5, lift: 8 }, { cls: 'cyan', text: () => av.visible ? 'Velocity' : '', at: v => v.set(-.22, YP + s.y + CY + (s.v > 0 ? Math.max(.05, s.v * .26) : 0), .2), pr: 5, lift: 8 }, { cls: 'amber', text: () => s.pad ? `Pad ${F(s.pad, 1)} N` : '', at: v => v.set(-.06, YP + .01 + s.pad * SC, .17), pr: 4, lift: 6 }];
      return s;
    }
  });
})();

/* ===== tabs/5-push-and-friction ===== */
/* Tab 5: a robot pusher and an 8 kg equipment case. Friction balances the push up to a limit. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, m = 8, X0 = -.42, XE = .5, SC = .0058, YT = .06, BW = .27, HP = Math.PI / 2, one = [1, 1, 1], ZERO = [0, 0, 0];
  const SURF = { mat: { n: 'Rubber mat', max: 40, k: 32 }, wood: { n: 'Wood', max: 24, k: 18 }, plastic: { n: 'Smooth plastic', max: 12, k: 9 } };
  const PROG = { hold: [[1.1, 8], [1.1, 14], [1.8, 22]], go: [[.9, 20], [9, 26]], steady: [[.62, 25.5], [4, 18]], slick: [[.9, 10], [9, 16]] }, RAMP = 60;
  LAB.tabs.push({
    nav: 'Push and friction', title: 'When does it start to move?', startLabel: 'Push', hold: 2.2,
    explain: 'Push a heavy case gently and it does not move. Friction acts against the push and balances it. Friction has a limit, so a large enough push moves the case.',
    params: [{ key: 'u', type: 'choice', label: 'Surface', def: 'wood', physical: true, options: Object.keys(SURF).map(v => ({ v, label: SURF[v].n })) }, { key: 'F', type: 'range', label: 'Push of the robot', min: 0, max: 50, step: 1, dec: 0, unit: 'N', def: 10 }],
    reads: [{ k: 'p', label: 'Push', c: 'amber' }, { k: 'f', label: 'Friction', c: 'amber' }, { k: 'n', label: 'Net force', c: 'net' }, { k: 'v', label: 'Velocity', c: 'cyan' }],
    steps: ['Press Push and raise the force slowly. Friction grows with it.', 'Find the push at which the case starts to slide.', 'While it slides on wood, set the push to 18 N. The speed stays the same.', 'Compare the three surfaces.'],
    remember: ['Friction acts against the sliding of an object.', 'While the case is at rest, friction is exactly as large as the push.', 'Push larger than friction: it speeds up. Push equal to friction while sliding: steady speed.'],
    auto: [{ set: { u: 'wood', prog: 'hold' }, say: 'The push grows, and friction grows to match it.' }, { set: { u: 'wood', prog: 'go' }, say: 'Above 24 N friction cannot balance the push: the case slides.' }, { set: { u: 'wood', prog: 'steady' }, say: 'Sliding with equal push and friction: a steady speed.' }, { set: { u: 'plastic', prog: 'slick' }, say: 'Smooth plastic: a much smaller push is enough.' }],
    note: 'Simplified: typical friction values. Weight (78 N) and the support of the surface also balance.',
    build() {
      const { scene, root } = LAB.engine.stage(2.7), s0 = { root }, b = new K.Batch(), g = new T.Group(); LAB.island(s0, 2.4, .95, { plain: true }); root.add(g);
      b.add(K.rbox(1.76, .034, .44, .012), M.shell(0xcfd9e1), [0, .018, 0]).add(K.box(1.66, .006, .003), M.cyan(2), [0, .018, .2215], ZERO, one, true); const tops = {}; const slab = (k, mt) => { tops[k] = K.mesh(K.rbox(1.62, .026, .33, .006), mt, [0, YT - .013, .03]); g.add(tops[k]); };
      slab('wood', new T.MeshPhysicalMaterial({ map: (() => { const t = M.wood().map.clone(); t.needsUpdate = true; t.repeat.set(1.3, 2.6); return t; })(), color: 0xffffff, roughness: .5, clearcoat: .25, clearcoatRoughness: .4 })); slab('mat', new T.MeshStandardMaterial({ color: 0x2b3036, roughness: .96, bumpMap: K.canvasTex(256, 256, (c, w) => { c.fillStyle = '#444'; c.fillRect(0, 0, w, w); c.fillStyle = '#fff'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.beginPath(); c.arc(i * 32 + 16, j * 32 + 16, 9, 0, 7); c.fill(); } }, { data: true, repeat: [7, 7] }), bumpScale: .005 })); slab('plastic', new T.MeshPhysicalMaterial({ color: 0xbfe3f2, roughness: .08, clearcoat: 1, clearcoatRoughness: .03 }));
      // ruler along the front edge, 0 at the start line
      g.add(K.mesh(new T.PlaneGeometry(1.62, .042).rotateX(-.9), new T.MeshStandardMaterial({ roughness: .6, map: K.canvasTex(3240, 84, (c, w, h) => { c.fillStyle = '#e9f0f5'; c.fillRect(0, 0, w, h); c.fillStyle = '#0c2340'; c.textAlign = 'center'; for (let i = -16; i <= 110; i += 2) { const x = (i / 100 + X0 + .81) * 2000, B = i % 10 === 0; if (x < 8 || x > w - 8) continue; c.fillRect(x - 2, 0, 4, B ? 30 : 16); if (B && i >= 0) { c.font = '700 44px system-ui,sans-serif'; c.fillText((i / 100).toFixed(1), x, 76); } } }) }), [0, .05, .213], null, false));
      // guide beam with the robot carriage
      b.add(K.rbox(1.76, .05, .05, .01), M.shell(0x8d9aa8), [0, .1, -.22]).add(K.rbox(1.7, .012, .014, .004, 1), M.chrome(), [0, .13, -.22]).add(K.rbox(1.7, .01, .008, .003, 1), M.black(), [0, .1, -.193]); for (const x of [-.8, 0, .8]) b.add(K.rbox(.05, .08, .05, .01), M.black(), [x, .05, -.22]);
      const ro = new T.Group(), rb = new K.Batch(), px = -BW / 2; rb.add(K.rbox(.17, .08, .1, .018), M.shell(), [px - .19, .165, -.22]).add(K.rbox(.12, .03, .104, .008), M.paint(0xff9d1e), [px - .19, .165, -.22]).add(K.cyl(.045, .05, .05, 40), M.black(), [px - .19, .225, -.22]).add(K.cyl(.043, .043, .012, 40), M.cyan(2), [px - .19, .256, -.22], ZERO, one, true).add(K.cyl(.04, .044, .05, 40), M.shell(0xe4e9ee), [px - .19, .286, -.22]).add(K.rbox(.07, .06, .27, .026, 3), M.shell(), [px - .19, .315, -.11]).add(K.cyl(.04, .04, .075, 40), M.frame(0x3a4656), [px - .19, .3, 0]).add(K.cyl(.034, .034, .13, 36), M.shell(0xe4e9ee), [px - .19, .22, 0]).add(K.zcyl(.04, .04, .085, 40), M.black(), [px - .19, YT + .09, 0]).add(K.zcyl(.03, .03, .09, 40), M.paint(0xff9d1e), [px - .19, YT + .09, 0]).add(K.cyl(.02, .024, .1, 32), M.shell(), [px - .125, YT + .09, 0], [0, 0, HP]).add(K.cyl(.032, .032, .03, 40), M.steel(), [px - .066, YT + .09, 0], [0, 0, HP]).add(new T.TorusGeometry(.0325, .0026, 8, 40), M.cyan(2.2), [px - .066, YT + .09, 0], [0, HP, 0], one, true).add(K.rbox(.024, .09, .15, .008), M.frame(0x3a4656), [px - .035, YT + .09, 0]).add(K.rbox(.018, .1, .16, .006), M.rubber(), [px - .011, YT + .09, 0]).build(ro); g.add(ro);
      const led = K.screen(.12, .06, 256); led.position.set(px - .19, .215, .0365); led.scale.set(.52, .52, 1); ro.add(led);
      // equipment case
      const ca = new T.Group(), cb = new K.Batch(), H = .2, D = .22; cb.add(K.rbox(BW, H, D, .02, 3), M.shell(0x24415f), [0, H / 2 + .004, 0]); for (const y of [.05, .105]) cb.add(K.rbox(BW + .006, .012, D + .006, .005), M.shell(0x2d5078), [0, y, 0]); cb.add(K.rbox(BW + .008, .014, D + .008, .005), M.steel(), [0, .152, 0]).add(K.rbox(BW - .01, .008, D - .01, .003, 1), M.steel(), [0, .004, 0]); for (const x of [-1, 1]) { for (const z of [-1, 1]) for (const y of [.018, H - .01]) cb.add(K.rbox(.044, .036, .044, .012), M.black(), [x * (BW / 2 - .017), y, z * (D / 2 - .017)]); cb.add(K.rbox(.03, .042, .012, .004), M.metal(0xd8b25a, .3), [x * .075, .152, D / 2 + .006]); } cb.add(K.tube([[-.05, H + .002, 0], [-.045, H + .028, 0], [.045, H + .028, 0], [.05, H + .002, 0]], .007, 30, 12, false, .5), M.black()).add(K.box(.05, .004, .002), M.cyan(2), [0, .105, D / 2 + .004], ZERO, one, true);
      cb.build(ca); ca.add(K.mesh(new T.PlaneGeometry(.12, .036), new T.MeshStandardMaterial({ roughness: .5, map: K.canvasTex(480, 144, (c, w, h) => { c.fillStyle = '#e9f0f5'; c.fillRect(0, 0, w, h); c.fillStyle = '#0c2340'; c.font = '800 96px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('8 kg', w / 2, h / 2 + 4); }) }), [0, .0775, D / 2 + .0012], null, false)); g.add(ca);
      const mon = LAB.monitor(root, b, .66, .4, .36, .6, -.32, 860); b.build(g); const A = LAB.vecs(root), dots = LAB.dots(root, 50, .008, 0x7fe0ff, .95);
      const s = {
        scene, root, mirror: s0.mirror, cull: s0.cull, cam: { target: [0, .37, 0], dir: [.1, .3, 1], w: 2.0, h: 1.02, wNarrow: 1.98, min: .3, max: 1.4, floor: .08 }, t: 0, done: false, U: () => SURF[s.P.u],
        reset() { s.prog = LAB.app.mode === 'auto' && PROG[s.P.prog] || null; s.t = 0; s.done = s.end = false; s.x = 0; s.v = 0; s.f = 0; s.slide = false; s.tr = [[0, 0]]; s.mk = [0]; if (s.prog) s.P.F = s.prog[0][1]; },
        manual() { s.P.prog = null; s.P.F = 10; s.reset(); }, onParam() { if (s.done) s.reset(); },
        fr: () => s.slide ? s.U().k : Math.min(s.f, s.U().max), net: () => { const n = s.f - s.fr(); return Math.abs(n) < 1e-6 ? 0 : n; },
        step(dt) {
          let h = dt; while (h > 1e-9 && !s.done) { const e = Math.min(h, 1 / 480); h -= e; if (s.prog) { const w = LAB.script(s.prog, s.t); if (s.P.F !== w) { s.P.F = w; if (s.P.prog === 'steady' && w === 18) s.f = 18; } } const d = s.P.F - s.f; s.f += Math.sign(d) * Math.min(Math.abs(d), RAMP * e);
            if (!s.slide && s.f > s.U().max) { s.slide = true; s.tr.push([s.f, s.U().max]); } if (s.slide) { const a = (s.f - s.U().k) / m; let v = s.v + a * e; if (v <= 0 && a < 0) { v = 0; s.slide = false; } s.x += (s.v + v) / 2 * e; s.v = v; }
            s.t += e; if (Math.floor(s.t / .2 + 1e-6) >= s.mk.length) s.mk.push(s.x); if (s.x >= XE - X0) { s.x = XE - X0; s.end = s.done = true; } if (s.prog && s.t >= s.prog.reduce((q, z) => q + z[0], 0)) s.done = true; }
          const l = s.tr[s.tr.length - 1], p = [s.f, s.fr()]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > .25) s.tr.push(p); if (s.tr.length > 900) s.tr.shift();
        },
        sync() {
          const x = X0 + s.x, U = s.U(), fr = s.fr(), n = s.net(); for (const k in tops) tops[k].visible = k === s.P.u; ca.position.set(x, YT, 0); ro.position.x = x; K.say(led, 'PUSH', F(s.f, 0) + ' N', '#ff8aa0');
          A.off(); const z = D / 2 + .03; if (s.f > .3) A.R.put([x - BW / 2 - s.f * SC, YT + .125, z], [1, 0, 0], s.f * SC); if (fr > .3) A.L.put([x + BW / 2 + .02 + fr * SC, YT + .016, z], [-1, 0, 0], fr * SC); if (n > .3) A.N.put([x, YT + .285, 0], [1, 0, 0], Math.max(.05, n * SC * 1.6)); if (s.v > .01 && !s.done) A.V.put([x, YT + .35, 0], [1, 0, 0], .03 + s.v * .22);
          dots.put(s.slide || s.x ? s.mk.filter((q, i) => i && q !== s.mk[i - 1]).slice(-50).map(q => [X0 + q, YT + .001, .17]) : []);
          mon.set([s.tr.length, F(s.f, 1), s.P.u, s.slide].join(), (c, w, h) => {
            const L = 92, R = w - 40, UP = 104, B = h - 80, X = f => L + (R - L) * f / 50, Y = f => B - (B - UP) * f / 45; c.lineWidth = 2; for (let i = 0; i <= 50; i += 10) { c.strokeStyle = 'rgba(120,200,240,.2)'; c.beginPath(); c.moveTo(X(i), UP); c.lineTo(X(i), B); if (i <= 40) { c.moveTo(L, Y(i)); c.lineTo(R, Y(i)); } c.stroke(); c.fillStyle = '#a9c8dc'; c.font = '600 28px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText(i, X(i), B + 34); if (i && i <= 40) { c.textAlign = 'right'; c.fillText(i, L - 12, Y(i) + 10); } }
            c.textAlign = 'left'; c.fillStyle = '#dff3ff'; c.font = '700 36px system-ui,sans-serif'; c.fillText('Friction (N)', 28, 54); c.textAlign = 'right'; c.font = '600 28px system-ui,sans-serif'; c.fillStyle = '#a9c8dc'; c.fillText('push (N)', R, h - 12); c.strokeStyle = 'rgba(255,190,80,.75)'; c.setLineDash([14, 12]); c.lineWidth = 3; c.beginPath(); c.moveTo(L, Y(U.max)); c.lineTo(R, Y(U.max)); c.stroke(); c.setLineDash([]); c.fillStyle = '#ffc861'; c.fillText(`limit ${U.max} N`, R, Y(U.max) - 12);
            c.strokeStyle = '#ff5c7c'; c.lineWidth = 8; c.lineJoin = 'round'; c.beginPath(); s.tr.forEach(p => c.lineTo(X(p[0]), Y(p[1]))); c.lineTo(X(s.f), Y(s.fr())); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(X(s.f), Y(s.fr()), 11, 0, 7); c.fill();
          });
        },
        clock: () => !s.t ? 'ready' : s.done ? 'finished' : 't = ' + F(s.t) + ' s',
        read() {
          const n = s.net(), fr = s.fr(), U = s.U(), mv = s.v > .01; let v; if (!s.t) v = ['equation', 'Ready to push', `The case rests on ${U.n.toLowerCase()}. How large a push will move it?`]; else if (s.end) v = ['equation', 'The case reached the end', 'Press Run again. Try a smaller push or another surface.'];
          else if (!s.slide) v = ['equation rest', 'Balanced: the case stays at rest', s.f < .05 ? 'There is no push, so there is no friction.' : `Friction matches the ${F(s.f, 0)} N push. On this surface it can grow up to ${U.max} N.`]; else if (Math.abs(n) < .05) v = ['equation rest', 'Balanced: sliding at a steady speed', `Push and friction are both ${U.k} N. The case keeps its speed.`]; else v = ['equation', n > 0 ? 'Unbalanced: speeding up' : 'Unbalanced: slowing down', n > 0 ? `The push is larger than the sliding friction of ${U.k} N.` : `The sliding friction of ${U.k} N is larger than the push.`];
          return { r: { p: LAB.lr(s.f), f: fr > .05 ? F(fr, 0) + ' N ←' : '0 N', n: Math.abs(n) < .05 ? '0 N' : LAB.lr(n), v: mv ? F(s.v, 2) + ' m/s →' : '0 m/s' }, verdict: v };
        }
      };
      s.labels = [{ cls: 'amber', text: () => A.R.visible ? `Push ${F(s.f, 0)} N` : '', at: v => v.set(X0 + s.x - BW / 2 - s.f * SC * .6, YT + .135, D / 2 + .03), pr: 6, lift: 8 }, { cls: 'amber', text: () => A.L.visible ? `Friction ${F(s.fr(), 0)} N` : '', at: v => v.set(X0 + s.x + BW / 2 + .05 + s.fr() * SC * .5, YT + .016, D / 2 + .03), pr: 7, lift: -34 }, { cls: 'gold', text: () => A.N.visible ? 'Net force' : '', at: v => v.set(X0 + s.x - .02, YT + .285, 0), pr: 5, lift: 6 }, { cls: 'cyan', text: () => A.V.visible ? 'Velocity' : '', at: v => v.set(X0 + s.x + .06 + s.v * .22, YT + .36, 0), pr: 4, lift: 8 }, { text: () => s.t ? '' : 'Robot pusher', at: v => v.set(X0 - BW / 2 - .19, .35, -.05), pr: 2 }, { text: () => s.t ? '' : 'Equipment case', at: v => v.set(X0, YT + .23, 0), pr: 3 }];
      return s;
    }
  });
})();

/* ===== tabs/6-challenge ===== */
/* Tab 6: a capsule in a glass transit tube. Two cables pull it. Add one thruster force to complete each mission. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, m = 8, X = .6, T0 = .6, YC = .27, RT = .135, SC = .026, HP = Math.PI / 2, one = [1, 1, 1], ZERO = [0, 0, 0], STOP = 0, got = new Set(), FRESH = { d: 0, F: 1 };
  const MIS = {
    1: { n: 'Hold it still', q: 'The left cable pulls the capsule with 5 N. Add a thrust that keeps it at rest.', L: 5, R: 0, x: 0, v: 0, ok: n => n === 0, eff: 'Your 5 N to the right balanced the 5 N to the left.' },
    2: { n: 'Two cables', q: 'Both cables pull: 3 N to the left and 8 N to the right. Keep the capsule at rest.', L: 3, R: 8, x: 0, v: 0, ok: n => n === 0, eff: '3 N and your 5 N to the left balance 8 N to the right.' },
    3: { n: 'Keep it steady', q: 'The capsule already moves to the right at 0.30 m/s. Keep its velocity the same.', L: 6, R: 2, x: -.5, v: .3, ok: n => n === 0, eff: 'With balanced forces the capsule kept moving at 0.30 m/s.' },
    4: { n: 'Start it moving', q: 'Make a net force of exactly 3 N to the left.', L: 4, R: 6, x: 0, v: 0, ok: n => n === -3, eff: '4 N + 5 N − 6 N = 3 N to the left. The capsule sped up to the left.' },
    5: { n: 'Slow it down', q: 'The capsule moves to the right at 0.40 m/s. Stop it before the red line.', L: 5, R: 5, x: -.4, v: .4, ok: n => n <= -2, eff: 'The net force acted against the motion, so the capsule slowed down and stopped.' }
  };
  /* Motion with a constant net force after the brake opens. Mission 5 ends when the capsule stops. */
  const plan = (M1, n) => { const a = n / m, x = t => M1.x + M1.v * t + a * t * t / 2, v = t => M1.v + a * t; let t = 0; while (t < 3.3) { t += .001; if (Math.abs(x(t)) >= X) break; if (M1.n === 'Slow it down' && v(t) <= 0) break; } return { T: t, x, v }; }; LAB.dockPlan = plan; LAB.dockMis = MIS;
  LAB.tabs.push({
    nav: 'Challenge', title: 'Control the capsule', startLabel: 'Go', pips: 5, hold: 2.8,
    explain: 'Two cables pull the capsule. You control its thruster. Work out the net force, then choose the direction and size of the thrust.',
    params: [{ key: 'm', type: 'choice', label: 'Mission', def: 1, physical: true, options: [1, 2, 3, 4, 5].map(v => ({ v, label: String(v) })) }, { key: 'd', type: 'choice', label: 'Direction of the thrust', def: 0, physical: true, options: [{ v: -1, label: '← Left' }, { v: 1, label: 'Right →' }] }, { key: 'F', type: 'range', label: 'Size of the thrust', min: 1, max: 10, step: 1, dec: 0, unit: 'N', def: 1, physical: true }, { key: 'go', type: 'pad', label: 'Continue', options: [{ v: 'next', label: 'Next mission' }] }],
    reads: [{ k: 'l', label: 'Left cable', c: 'amber' }, { k: 'r', label: 'Right cable', c: 'amber' }, { k: 't', label: 'Your thrust', c: 'amber' }, { k: 'v', label: 'Velocity', c: 'cyan' }],
    steps: ['Read the mission and the pull of each cable.', 'Decide what net force you need.', 'Choose the direction and the size of the thrust.', 'Press Go. If it does not work, use the result to correct your thrust.'],
    remember: ['To keep the velocity the same, make the net force zero.', 'To start, speed up, slow down or stop an object, use a net force.', 'Add all the forces on the object before you decide.'],
    auto: [{ set: { m: 1, d: 1, F: 5 }, say: '5 N to the right balances 5 N to the left.' }, { set: { m: 2, d: -1, F: 2 }, say: '2 N is too small: the forces are still unbalanced.' }, { set: { m: 2, d: -1, F: 5 }, say: '3 N + 5 N to the left balances 8 N to the right.' }, { set: { m: 3, d: 1, F: 4 }, say: 'Balanced forces: the capsule keeps its velocity.' }, { set: { m: 4, d: -1, F: 5 }, say: 'A net force of 3 N to the left starts it moving.' }, { set: { m: 5, d: -1, F: 3 }, say: 'A net force against the motion slows it down.' }],
    note: 'Simplified: steady forces, no rubbing on the magnetic rail and no air resistance.',
    build() {
      const { scene, root } = LAB.engine.stage(2.8), s0 = { root }, b = new K.Batch(), g = new T.Group(); LAB.island(s0, 2.6, .95); root.add(g); const wl = LAB.winch(g, b, -1.1, -1, YC), wr = LAB.winch(g, b, 1.1, 1, YC), HL = .86, RL = YC - .085;
      // glass tube, hoops and rail
      g.add(K.mesh(new T.CylinderGeometry(RT, RT, 2 * HL, 72, 1, true).rotateZ(HP), M.glass(0xbfe8ff, .1), [0, YC, 0], null, false)); for (let i = 0; i <= 6; i++) { const x = -HL + i * HL / 3; b.add(new T.TorusGeometry(RT + .004, .0085, 14, 80), M.shell(), [x, YC, 0], [0, HP, 0]).add(new T.TorusGeometry(RT + .013, .0022, 8, 80), M.cyan(2.2), [x, YC, 0], [0, HP, 0], one, true).add(K.rbox(.05, YC - RT - .02, .09, .012), M.shell(0x8d9aa8), [x, (YC - RT - .02) / 2 + .012, 0]).add(K.rbox(.08, .02, .18, .008), M.black(), [x, .011, 0]); }
      b.add(K.rbox(2 * HL, .014, .1, .004), M.black(), [0, RL - .02, 0]); for (const z of [-1, 1]) b.add(K.rbox(2 * HL, .012, .016, .004), M.shell(), [0, RL - .009, z * .04]).add(K.box(2 * HL, .003, .003), M.cyan(1.8), [0, RL - .004, z * .03], ZERO, one, true); for (let i = 0; i < 36; i++) b.add(K.once('coil3', () => K.rbox(.032, .006, .05, .002, 1)), M.copper(), [-HL + .024 + i * .0478, RL - .011, 0]);
      const red = new T.Group(); red.add(K.mesh(new T.TorusGeometry(RT - .006, .004, 8, 72), M.glow(0xff2f55, 2.4), null, [0, HP, 0], false)); red.position.set(STOP, YC, 0); g.add(red);
      // capsule
      const cp = new T.Group(), c = new K.Batch(), w = M.shell(0xeef3f7); c.add(K.hull([[-.15, .002, .008, .008, .008, 2], [-.142, .002, .024, .022, .022, 2.1], [-.11, .001, .047, .044, .042, 2.3], [-.05, 0, .06, .056, .054, 2.5], [.05, 0, .06, .056, .054, 2.5], [.11, .001, .047, .044, .042, 2.3], [.142, .002, .024, .022, .022, 2.1], [.15, .002, .008, .008, .008, 2]], { along: 90, round: 64, ends: .5 }), w).add(K.hull([[-.085, .012, .02, .034, .01, 2.3], [-.06, .012, .046, .0465, .01, 2.4], [0, .012, .0525, .0485, .01, 2.5], [.06, .012, .046, .0465, .01, 2.4], [.085, .012, .02, .034, .01, 2.3]], { along: 50, round: 48 }), LAB.phy('cp-gl', { color: 0x0b2740, roughness: .04, metalness: .6, clearcoat: 1, envMapIntensity: 1.6 }));
      for (const z of [-1, 1]) c.add(K.rbox(.15, .005, .003, .0015, 1), M.cyan(2.4), [0, -.006, z * .0605], ZERO, one, true).add(K.rbox(.16, .01, .01, .004), M.paint(0xff9d1e), [0, -.026, z * .0535]).add(K.rbox(.13, .012, .018, .004), M.frame(0x3a4656), [0, -.07, z * .036]).add(K.rbox(.02, .03, .012, .004), M.frame(0x3a4656), [-.04, -.055, z * .036]).add(K.rbox(.02, .03, .012, .004), M.frame(0x3a4656), [.04, -.055, z * .036]); for (const q of [-1, 1]) c.add(new T.TorusGeometry(.009, .003, 10, 24), M.steel(), [q * .156, 0, 0], [HP, 0, 0]); c.add(K.cyl(.012, .016, .016, 24), M.black(), [0, .064, 0]).build(cp); g.add(cp);
      const fan = LAB.fan(.03); fan.position.set(0, .097, 0); cp.add(fan); b.build(g); const a = LAB.vecs(root, .0088), a3 = K.vec(K.FORCE, .0088), dots = LAB.dots(root, 40, .008, 0x7fe0ff, .95); root.add(a3);
      const s = LAB.timed({
        scene, root, mirror: s0.mirror, cull: s0.cull, res: null, passed: () => got, cam: { target: [0, .32, 0], dir: [.12, .25, 1], w: 2.66, h: 1.0, wNarrow: 2.56, min: .28, max: 1.4, floor: .08 }, tmax: 3, M: () => MIS[s.P.m], ready: () => !!s.P.d, thr: () => s.P.d * s.P.F, net: () => s.M().R - s.M().L + s.thr(),
        reset() { s.res = null; s.nudge = false; s.pl = plan(s.M(), s.net()); s.tmax = T0 + s.pl.T; s.restart(); }, manual() { Object.assign(s.P, FRESH); s.reset(); }, action() { s.P.m = s.P.m % 5 + 1; Object.assign(s.P, FRESH); s.reset(); return 'stop'; }, onParam(k) { if (k === 'm') { Object.assign(s.P, FRESH); s.reset(); } },
        /* Missions 3 and 5 start in motion: the launcher has set the speed, so the clock starts with the capsule at its start line. */
        at(t) { const u = Math.max(0, t - T0); return { x: s.pl.x(u), v: u || !s.M().v ? s.pl.v(u) : 0 }; },
        sync() {
          const q = s.q = s.at(s.t), M1 = s.M(), n = s.net(), th = s.thr(); cp.position.set(q.x, YC, 0); wl.set(q.x - .165, M1.L); wr.set(q.x + .165, M1.R); fan.rotation.y = th < 0 ? Math.PI : 0; fan.set(s.t, th, 10); red.visible = s.P.m === 5;
          a.off(); const z = .0; if (M1.L) a.L.put([q.x - .17, YC, z], [-1, 0, 0], M1.L * SC); if (M1.R) a.R.put([q.x + .17, YC, z], [1, 0, 0], M1.R * SC); a3.put([q.x + Math.sign(th) * .035, YC + .097, 0], [Math.sign(th) || 1, 0, 0], Math.abs(th) * SC); const show = s.t >= T0; if (show && n) a.N.put([q.x, YC + RT + .09, 0], [Math.sign(n), 0, 0], Math.max(.05, Math.abs(n) * SC)); const mv = show ? q.v : M1.v; if (Math.abs(mv) > .005 && !(s.done && s.P.m === 5)) a.V.put([q.x, YC + RT + .16, 0], [mv, 0, 0], .04 + Math.abs(mv) * .35);
          const L = []; for (let t = T0; t <= s.t + 1e-6 && show; t += .2) { const y = s.at(t).x; if (!L.length || Math.abs(y - L[L.length - 1][0]) > .004) L.push([y, .003, .13]); } dots.put(L.length > 1 ? L : []);
        },
        clock: () => s.done ? 'finished' : !s.t ? 'ready' : s.t < T0 ? 'get ready' : 't = ' + F(s.t - T0) + ' s',
        read() {
          const M1 = s.M(), n = s.net(), mv = s.t >= T0 ? s.q.v : M1.v, mn = Math.abs(mv) < .005; let v = ['equation', `Mission ${s.P.m}: ${M1.n}`, M1.q]; if (s.nudge) v = ['equation', 'Choose a direction first', M1.q];
          if (s.res) v = ['equation rest', `Mission ${s.P.m} complete`, M1.eff]; else if (s.res === false) v = ['equation', `Not yet: net force ${LAB.lr(n)}`, s.P.m === 4 ? 'You need 3 N to the left. Add the pulls first, then see what is missing.' : s.P.m === 5 ? (n < 0 ? 'The capsule slowed down, but passed the red line. Use a larger thrust.' : 'The net force must act against the motion.') : `The forces did not balance, so the velocity changed. ${Math.sign(n) === Math.sign(s.thr()) ? s.P.d === Math.sign(M1.L - M1.R) ? 'The thrust was too large.' : 'Try the other direction.' : 'The thrust was too small.'}`];
          return { r: { l: M1.L ? M1.L + ' N ←' : '0 N', r: M1.R ? M1.R + ' N →' : '0 N', t: s.P.d ? LAB.lr(s.thr()) : 'not set', v: mn || s.done && s.P.m === 5 ? '0 m/s' : F(Math.abs(mv), 2) + ' m/s ' + (mv > 0 ? '→' : '←') }, verdict: v };
        }
      }, () => { s.res = null; if (s.done && s.ready()) { s.res = s.M().ok(s.net()); if (s.res && LAB.app.mode === 'manual') got.add(s.P.m); } });
      s.labels = [{ cls: 'amber', text: () => s.M().L ? s.M().L + ' N' : '', at: v => v.set(s.q.x - .17 - s.M().L * SC * .5, YC - .01, 0), pr: 6, lift: -30 }, { cls: 'amber', text: () => s.M().R ? s.M().R + ' N' : '', at: v => v.set(s.q.x + .17 + s.M().R * SC * .5, YC - .01, 0), pr: 6, lift: -30 }, { cls: 'amber', text: () => s.P.d ? `Thrust ${s.P.F} N` : 'Thruster', at: v => v.set(s.q.x + s.thr() * SC * .8, YC + .105, 0), pr: 7, lift: 10 }, { cls: 'gold', text: () => a.N.visible ? 'Net force' : s.t >= T0 && !s.net() ? 'Net force 0 N' : '', at: v => v.set(s.q.x - Math.sign(s.net()) * .1, YC + RT + .09, 0), pr: 5, lift: 6 }, { cls: 'cyan', text: () => a.V.visible ? 'Velocity' : '', at: v => v.set(s.q.x + Math.sign(s.q.v || s.M().v) * .16, YC + RT + .17, 0), pr: 4, lift: 6 }, { text: () => s.P.m === 5 ? 'Red line' : '', at: v => v.set(STOP, YC - RT, .02), lift: -34, pr: 3 }];
      return s;
    }
  });
})();

/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['tug', 'netforce', 'atrest', 'steady', 'friction', 'challenge'];
  const A = LAB.app = { i: -1, tab: null, sim: null, mode: 'auto', playing: false, sc: 0, hold: 0, busy: false, cache: [] };
  let ui = {}, lastUi = 0, visible = true;

  /* ---------- panel ---------- */
  const CLS = { amber: 'ground', cyan: 'moving', net: 'netf' };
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

