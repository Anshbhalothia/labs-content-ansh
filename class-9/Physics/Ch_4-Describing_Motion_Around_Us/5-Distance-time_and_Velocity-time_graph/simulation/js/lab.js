/* Motion graphs lab. Needs three.js r128 (three.min.js). Includes three.js r128 example add-ons (MIT). */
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

/* ===== models/tram-stop ===== */
(function () {
  const K = LAB.kit, M = K.mat;
  LAB.busStop = (b, x, y, z) => {
    const m = M.satin(0x20344c), f = M.metal(0xb4bbc0, .3);
    for (const s of [-1.1, 1.1]) for (const d of [-.45, .45]) b.add(K.rbox(.07, 2.3, .07, .02), m, [x + s, y + 1.15, z + d]);
    b.add(K.rbox(2.6, .09, 1.3, .035), m, [x, y + 2.34, z]).add(K.rbox(2.62, .03, 1.32, .01), M.satin(0xffc20e), [x, y + 2.28, z]);
    b.add(K.box(2.1, 1.7, .015), M.glass(0xbfe0ea, .2), [x, y + 1.25, z - .45]).add(K.box(.015, 1.7, .82), M.glass(0xbfe0ea, .2), [x + 1.1, y + 1.25, z]);
    b.add(K.rbox(1.6, .06, .34, .02), M.wood(), [x, y + .46, z - .22]); for (const s of [-.6, .6]) b.add(K.rbox(.05, .44, .28, .015), f, [x + s, y + .22, z - .22]);
    b.add(K.cyl(.03, .03, 2.5, 16), f, [x - 1.55, y + 1.25, z + .4]).add(K.rbox(.05, .5, .5, .02), M.satin(0x1f74d6), [x - 1.55, y + 2.45, z + .4], [0, Math.PI / 2, 0]).add(K.rbox(.3, .2, .02, .008), M.satin(0xffffff), [x - 1.55, y + 2.47, z + .43]);
  };
})();

/* ===== models/graph-board ===== */
/* A graph board that stands in the scene. Curves, points and slope triangles are 3D parts, drawn from the same functions that move the models. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  K.DIST = 0xdc143c;
  /* Flat round line through a list of [x, y] points, with mitred corners. */
  K.trace = (color, r = .05, N = 260, i = .75) => {
    const S = 8, g = new T.BufferGeometry(), P = new Float32Array(N * S * 3), Q = new Float32Array(N * S * 3), ix = [];
    for (let i = 0; i < N - 1; i++) for (let k = 0; k < S; k++) { const a = i * S + k, b = i * S + (k + 1) % S; ix.push(a, b, a + S, b, b + S, a + S); }
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Q, 3)); g.setIndex(ix);
    const o = new T.Group(), m = K.mesh(g, M.glow(color, i), null, null, false), sg = new T.SphereGeometry(r, 14, 10), c0 = K.mesh(sg, M.glow(color, i), null, null, false), c1 = c0.clone(); m.frustumCulled = false; o.add(m, c0, c1);
    o.set = p => {
      const n = Math.min(N, p.length); o.visible = n > 1; if (n < 2) return;
      for (let i = 0; i < n; i++) {
        const c = p[i], a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], u = K.unit(a, c) || K.unit(c, b) || [1, 0], v = K.unit(c, b) || u, tx = u[0] + v[0], ty = u[1] + v[1], l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l, k = r / Math.max(.45, Math.abs(nx * -u[1] + ny * u[0]));
        for (let j = 0; j < S; j++) { const w = j / S * 2 * Math.PI, e = Math.cos(w), f = Math.sin(w), q = (i * S + j) * 3; P[q] = c[0] + nx * e * k; P[q + 1] = c[1] + ny * e * k; P[q + 2] = f * r; Q[q] = nx * e; Q[q + 1] = ny * e; Q[q + 2] = f; }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; g.setDrawRange(0, (n - 1) * S * 6); c0.position.set(p[0][0], p[0][1], 0); c1.position.set(p[n - 1][0], p[n - 1][1], 0);
    };
    return o;
  };
  K.unit = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return l < 1e-7 ? null : [x / l, y / l]; };
  /* Straight rod between two points of a graph */
  K.seg = (color, r = .022, i = .6) => { const m = K.mesh(new T.CylinderGeometry(r, r, 1, 8), M.glow(color, i), null, null, false); m.set = (x0, y0, x1, y1, z = 0) => { const L = Math.hypot(x1 - x0, y1 - y0); m.visible = L > .01; m.scale.y = Math.max(L, .001); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); m.rotation.z = Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2; }; return m; };
  const FONT = 'system-ui,-apple-system,"Segoe UI",sans-serif';
  /* o: W, H board size; tm, ts time axis end and step; vm, vs value axis end and step; name; unit; color */
  LAB.chart = o => {
    const g = new T.Group(), L = o.l || 1.28, B = 1.0, R = .42, U = .72, pw = o.W - L - R, ph = o.H - B - U, x0 = -o.W / 2 + L, fs = o.fs || .34;
    const X = t => x0 + t / o.tm * pw, Y = v => B + v / o.vm * ph, Z = .1;
    const px = Math.min(150, 2048 / o.W), tx = K.canvasTex(Math.round(o.W * px), Math.round(o.H * px), (c, w, h) => {
      const cx = x => (x + o.W / 2) * px, cy = y => h - y * px; c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#f5f8fc'; c.fillRect(cx(x0), cy(B + ph), pw * px, ph * px); c.textBaseline = 'middle';
      const gm = o.minor || [o.ts, o.vs]; c.fillStyle = '#e3eaf3'; for (let t = 0; t <= o.tm + 1e-6; t += gm[0]) c.fillRect(cx(X(t)) - 1, cy(B + ph), 2, ph * px); for (let v = 0; v <= o.vm + 1e-6; v += gm[1]) c.fillRect(cx(x0), cy(Y(v)) - 1, pw * px, 2);
      c.fillStyle = '#c5d1df'; for (let t = 0; t <= o.tm + 1e-6; t += o.ts) c.fillRect(cx(X(t)) - 1.5, cy(B + ph), 3, ph * px); for (let v = 0; v <= o.vm + 1e-6; v += o.vs) c.fillRect(cx(x0), cy(Y(v)) - 1.5, pw * px, 3);
      c.fillStyle = '#002147'; c.fillRect(cx(x0) - 3, cy(B + ph + .16), 6, (ph + .16) * px); c.fillRect(cx(x0), cy(B) - 3, (pw + .16) * px, 6);
      const tip = (x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(.2 * px, 0); c.lineTo(-.06 * px, -.09 * px); c.lineTo(-.06 * px, .09 * px); c.fill(); c.restore(); }; tip(cx(x0), cy(B + ph + .16), -Math.PI / 2); tip(cx(x0 + pw + .16), cy(B), 0);
      c.font = `700 ${fs * px}px ${FONT}`; c.textAlign = 'center'; for (let t = o.ts; t <= o.tm + 1e-6; t += o.ts) c.fillText(+t.toFixed(2), cx(X(t)), cy(B - .25)); c.textAlign = 'right'; for (let v = o.vs; v <= o.vm + 1e-6; v += o.vs) c.fillText(+v.toFixed(2), cx(x0 - .12), cy(Y(v))); c.fillText('0', cx(x0 - .1), cy(B - .2));
      c.textAlign = 'center'; c.font = `700 ${fs * px}px ${FONT}`; c.fillText('Time (s)', cx(x0 + pw / 2), cy(.3)); c.fillStyle = '#' + (o.color || 0x002147).toString(16).padStart(6, '0'); c.save(); c.translate(cx(-o.W / 2 + .3), cy(B + ph / 2)); c.rotate(-Math.PI / 2); c.fillText(o.name + ' (' + o.unit + ')', 0, 0); c.restore();
      c.fillStyle = '#002147'; c.font = `800 ${fs * 1.02 * px}px ${FONT}`; c.fillText(o.title || o.name + '-time graph', cx(x0 + pw / 2), cy(o.H - .3));
    });
    g.add(K.mesh(new T.PlaneGeometry(o.W - .06, o.H - .06), new T.MeshStandardMaterial({ map: tx, color: 0x8c8c8c, emissive: 0xf4f8ff, emissiveMap: tx, emissiveIntensity: .62, roughness: .8 }), [0, o.H / 2, .05], null, false)); g.children[0].receiveShadow = false; // no shadows across the graph
    const b = new K.Batch(), fr = M.satin(0x0a3058), al = M.metal(0xb4bbc0, .32); b.add(K.rbox(o.W, o.H, .06, .02), M.satin(0xe9edf2), [0, o.H / 2, -.01]); for (const y of [0, o.H]) b.add(K.rbox(o.W + .16, .1, .13, .035, 3), fr, [0, y, 0]); for (const s of [1, -1]) b.add(K.rbox(.1, o.H + .1, .13, .035, 3), fr, [s * (o.W / 2 + .03), o.H / 2, 0]);
    if (o.leg) for (const s of [1, -1]) { const x = s * (o.W / 2 - .7); b.add(K.cyl(.055, .055, o.leg, 18), al, [x, -o.leg / 2, -.04]).add(K.rbox(.5, .07, .8, .03), fr, [x, -o.leg + .035, 0]).add(K.rbox(.16, .2, .16, .03), fr, [x, -.06, -.02]); }
    b.build(g);
    const lay = new T.Group(); lay.position.z = Z; g.add(lay);
    const C = { g, lay, X, Y, tm: o.tm, vm: o.vm,
      at: (v, t, y, dz = 0) => g.localToWorld(v.set(X(t), Y(y), Z + dz)),
      /* Points of a function of time, with extra samples at its corners. */
      pts: (f, t, knots = [], t0 = 0, n = 90) => { const q = []; for (let i = 0; i <= n; i++) q.push(t0 + (t - t0) * i / n); for (const k of knots) if (k > t0 && k < t) q.push(k); q.sort((a, b) => a - b); return q.map(u => [X(u), Y(f(u))]); },
      line(color, r, i) { const l = K.trace(color, r, 260, i); lay.add(l); l.draw = (f, t, knots, t0) => { if (t - (t0 || 0) < 1e-4) { l.visible = false; return; } l.set(C.pts(f, t, knots, t0)); }; return l; },
      seg(color, r, i) { const s = K.seg(color, r, i); lay.add(s); s.put = (t0, v0, t1, v1, z = 0) => s.set(X(t0), Y(v0), X(t1), Y(v1), z); return s; },
      dot(color, r = .1) { const d = K.mesh(new T.SphereGeometry(r, 20, 14), M.glow(color, .8), null, null, false); lay.add(d); d.put = (t, v) => d.position.set(X(t), Y(v), .03); return d; },
      /* Moving point with guide lines to both axes */
      bead(color) { const d = C.dot(color, .125), h = C.seg(0x63758b, .016, .5), v = C.seg(0x63758b, .016, .5), ring = K.mesh(new T.TorusGeometry(.17, .025, 10, 32), M.satin(0xffffff), null, null, false); lay.add(ring); return { put: (t, y, guides = true) => { d.put(t, y); ring.position.copy(d.position); h.put(0, y, t, y); v.put(t, 0, t, y); if (!guides) h.visible = v.visible = false; } }; },
      /* Filled region between two functions of time */
      fill(color, op = .4, z = -.04) {
        const N = 80, q = new T.BufferGeometry(), P = new Float32Array(N * 6), I = []; for (let i = 0; i < N * 2; i++) P[i * 3 + 2] = 0; for (let i = 0; i < N - 1; i++) I.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3); const nr = new Float32Array(N * 6); for (let i = 2; i < nr.length; i += 3) nr[i] = 1;
        q.setAttribute('position', new T.BufferAttribute(P, 3)); q.setAttribute('normal', new T.BufferAttribute(nr, 3)); q.setIndex(I); const m = K.mesh(q, new T.MeshStandardMaterial({ color: 0, emissive: color, emissiveIntensity: .75, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide }), [0, 0, z], null, false); m.frustumCulled = false; lay.add(m);
        m.draw = (top, bot, t0, t1) => { m.visible = t1 - t0 > 1e-4; for (let i = 0; i < N; i++) { const t = t0 + (t1 - t0) * i / (N - 1), x = X(t); P[i * 6] = P[i * 6 + 3] = x; P[i * 6 + 1] = Y(bot(t)); P[i * 6 + 4] = Y(top(t)); } q.attributes.position.needsUpdate = true; }; return m;
      },
      /* Slope triangle: run along time, rise along the value axis */
      tri() { const f = C.fill(0xffb300, .5, .0), a = C.seg(0x8a5a00, .034, .7), c = C.seg(0x8a5a00, .034, .7); return { put(t0, v0, t1, v1) { const lo = v0; f.draw(t => v0 + (v1 - v0) * (t - t0) / (t1 - t0 || 1), () => lo, t0, t1); a.put(t0, v0, t1, v0, .02); c.put(t1, v0, t1, v1, .02); }, hide() { f.visible = a.visible = c.visible = false; } }; }
    };
    return C;
  };
  /* Printed ruler from x0 to x1 along the track, leaning towards the viewer */
  LAB.ruler = (x0, x1, max, step, h = .5, css = '#0a3058', tail = ' m') => {
    const pad = .7, L = x1 - x0 + 2 * pad, px = Math.min(150, 4096 / L), t = K.canvasTex(Math.round(L * px), Math.round(h * px), (c, w, H) => { c.fillStyle = css; c.fillRect(0, 0, w, H); c.fillStyle = '#fff'; c.fillRect(pad * px, 0, (x1 - x0) * px, H * .05); c.font = `700 ${H * .56}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; for (let v = 0; v <= max; v += step / 2) { const x = (pad + (x1 - x0) * v / max) * px, big = v % step === 0; c.fillRect(x - 2, 0, 4, H * (big ? .32 : .18)); if (big) c.fillText(v + (v === max ? tail : ''), x, H * .92); } });
    const m = K.mesh(new T.PlaneGeometry(L, h).translate(0, h / 2, 0).rotateX(-.75), new T.MeshStandardMaterial({ map: t, color: 0xb0b0b0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12, roughness: .8 }), [(x0 + x1) / 2, 0, 0], null, false); return m;
  };
  /* Bar that grows along the track with the distance covered */
  K.bar = (color, x0, y, z, h = .05, d = .14) => { const m = K.mesh(K.box(1, h, d).translate(.5, 0, 0), M.glow(color, .7), [x0, y, z], null, false); m.len = (L, from = x0) => { m.visible = L > .004; m.position.x = from; m.scale.x = Math.max(.001, L); }; return m; };
})();

/* ===== models/tram ===== */
/* City tram, 13 m long, facing +x, with a tram stop. Metres. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  LAB.tram = () => {
    const g = new T.Group(), b = new K.Batch(), wh = [], cr = M.paint(0xf4f1e6), rd = M.paint(0xc8202f), gl = K.once('tramglass', () => new T.MeshPhysicalMaterial({ color: 0x16242f, roughness: .06, metalness: .55, clearcoat: 1, envMapIntensity: 1.2 })), dk = M.dark(), gy = M.satin(0x55616d), al = M.metal(0xb9c0c6, .3);
    const prof = (y0, y1, e) => { const x = y => y < 1.35 ? 6.5 : 6.5 - (y - 1.35) * .42; return [[-x(y0) - e, y0], [x(y0) + e, y0], ...(y0 < 1.35 && y1 > 1.35 ? [[6.5 + e, 1.35]] : []), [x(y1) + e, y1], [-x(y1) - e, y1], ...(y0 < 1.35 && y1 > 1.35 ? [[-6.5 - e, 1.35]] : [])]; };
    b.add(K.extrude(prof(.42, 3.25, -.16), 2.4, .16), cr).add(K.extrude(prof(.34, 1.02, -.1), 2.5, .1), rd).add(K.extrude(prof(1.1, 1.16, .0), 2.46, .02), M.paint(0xffc20e)).add(K.rbox(11.4, .16, 2.2, .07, 3), gy, [0, 3.3, 0]);
    // continuous window band with doors
    for (const s of [1, -1]) {
      b.add(K.rbox(11.1, 1.18, .05, .022, 3), gl, [0, 2.2, s * 1.2]); for (let x = -5.2; x < 5.6; x += 1.3) b.add(K.box(.055, 1.18, .02), dk, [x, 2.2, s * 1.228]); b.add(K.box(10.9, .035, .02), al, [0, 2.5, s * 1.229]);
      for (const x of [-3.25, 3.25]) { b.add(K.rbox(1.42, 2.35, .05, .02, 3), rd, [x, 1.72, s * 1.226]); for (const d of [-.34, .34]) b.add(K.rbox(.56, 1.85, .03, .012), gl, [x + d, 1.82, s * 1.25]); b.add(K.box(.02, 2.3, .02), dk, [x, 1.72, s * 1.258]).add(K.rbox(1.42, .06, .2, .02), al, [x, .52, s * 1.24]).add(K.rbox(.05, .05, .03, .01), M.glow(0x2ee06a, 1.4), [x + .8, 1.6, s * 1.24]); }
      for (let i = 0; i < 3; i++) b.add(K.box(1.5, .02, .012), dk, [0, .56 + i * .1, s * 1.256]); b.add(K.rbox(1.7, .24, .03, .01), M.satin(0xffffff), [0, 1.28, s * 1.222]);
      b.add(K.tube([[s * 6.1, 2.95, .9 * 1], [s * 6.45, 2.95, 1.25], [s * 6.5, 2.6, 1.34]], .02, 12, 6), dk).add(K.rbox(.06, .34, .16, .03), dk, [s * 6.5, 2.45, 1.36]).add(K.tube([[s * 6.1, 2.95, -.9], [s * 6.45, 2.95, -1.25], [s * 6.5, 2.6, -1.34]], .02, 12, 6), dk).add(K.rbox(.06, .34, .16, .03), dk, [s * 6.5, 2.45, -1.36]);
      // cab ends: windscreen, destination box, lamps, coupler
      b.add(K.rbox(.06, 1.35, 1.96, .025, 3), gl, [s * 6.17, 2.12, 0], [0, 0, s * .4]).add(K.rbox(.05, .3, 1.5, .02), dk, [s * 5.83, 2.98, 0], [0, 0, s * .4]).add(K.box(.02, .17, 1.2), M.glow(0xffa81f, 1.5), [s * 5.86, 2.99, 0], [0, 0, s * .4]);
      for (const z of [-.86, .86]) b.add(K.xlathe([[0, 0], [.13, 0], [.15, .05], [.13, .08], [0, .09]], 24), M.glow(s > 0 ? 0xfff1d0 : 0xff2018, s > 0 ? 2.2 : 1.1), [s * 6.44, .82, z], [0, s > 0 ? 0 : Math.PI, 0]); b.add(K.rbox(.4, .16, .24, .05), dk, [s * 6.6, .5, 0]).add(K.rbox(.12, .3, 2.1, .05), gy, [s * 6.42, .4, 0]);
    }
    // roof: cooling units and pantograph
    for (const x of [-3.4, 2.9]) { b.add(K.rbox(2.2, .3, 1.5, .08, 3), M.satin(0xc3ccd6), [x, 3.5, 0]); for (let i = 0; i < 9; i++) b.add(K.box(.05, .02, 1.1), dk, [x - .8 + i * .2, 3.655, 0]); }
    for (const s of [1, -1]) { K.rod(b, dk, [-.7, 3.42, s * .45], [.45, 4.1, s * .3], .035); K.rod(b, dk, [.45, 4.1, s * .3], [-.35, 4.78, s * .36], .026); b.add(K.cyl(.06, .08, .14, 14), M.satin(0x7d3f2f), [-.7, 3.42, s * .45]); } b.add(K.rbox(.12, .05, 1.6, .02), al, [-.35, 4.82, 0]); K.rod(b, dk, [.45, 4.1, -.3], [.45, 4.1, .3], .03);
    for (const x of [-3.9, 3.9]) { for (const s of [1, -1]) b.add(K.rbox(2.1, .2, .12, .04), dk, [x, .42, s * .92]); for (const d of [-.8, .8]) { const o = new T.Group(), q = new K.Batch(); for (const s of [1, -1]) q.add(K.zlathe([[.05, -.05], [.28, -.03], [.33, -.05], [.36, -.05], [.33, .05], [.28, .04], [.05, .06]], 32), M.metal(0x8d969d, .35), [0, 0, s * .76]).add(K.zcyl(.04, .04, .03, 10), dk, [.17, 0, s * .82]).add(K.zcyl(.04, .04, .03, 10), dk, [-.17, 0, s * .82]); q.add(K.zcyl(.05, .05, 1.5, 12), gy).build(o); o.position.set(x + d, .33, 0); g.add(o); wh.push(o); } }
    b.build(g); const sg = K.canvasTex(512, 72, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#a81525'; c.font = '800 52px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CITY TRAM 9', w / 2, h / 2 + 3); }); g.add(K.mesh(new T.PlaneGeometry(1.64, .23), new T.MeshStandardMaterial({ map: sg, color: 0xc8c8c8, roughness: .4 }), [0, 1.28, 1.24], null, false));
    return { g, roll: d => wh.forEach(o => { o.rotation.z = -d / .33; }) };
  };
})();

/* ===== models/speedboat ===== */
/* Sport boat, 7 m long, facing +x, with its driver. The waterline is y = 0. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  LAB.speedboat = (color, driver, num) => {
    const g = new T.Group(), hullG = new T.Group(), b = new K.Batch(), wt = M.paint(0xf6f8fb), pc = M.paint(color), dk = M.dark(), al = M.metal(0xd3d9de, .18), lt = M.cloth(0xe9e2d2);
    // V-shaped sections: keel, chine, sheer line and deck
    const ST = [[-3.3, -.34, .98, 0, 1.12, .62], [-2.2, -.38, 1.04, -.02, 1.2, .64], [-.6, -.4, 1.06, 0, 1.24, .69], [.9, -.38, .98, .06, 1.17, .77], [2.1, -.28, .74, .18, .93, .88], [3.0, -.05, .4, .38, .56, .98], [3.55, .32, .1, .62, .18, 1.06], [3.72, .66, .02, .82, .04, 1.09]];
    const cr = (x, k) => { let i = 0; while (i < ST.length - 2 && x > ST[i + 1][0]) i++; const a = ST[Math.max(0, i - 1)], p = ST[i], q = ST[i + 1], c = ST[Math.min(ST.length - 1, i + 2)], t = (x - p[0]) / (q[0] - p[0]), m1 = (q[k] - a[k]) / (q[0] - a[0] || 1) * (q[0] - p[0]), m2 = (c[k] - p[k]) / (c[0] - p[0]) * (q[0] - p[0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[k] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * q[k] + (t3 - t2) * m2; };
    const sec = (f, n = 60) => { const R = []; for (let i = 0; i <= n; i++) { const x = K.lerp(-3.3, 3.72, i / n), q = [1, 2, 3, 4, 5].map(k => cr(x, k)); R.push(f(x, ...q)); } return R; };
    const mir = h => [...h, ...h.slice().reverse().filter(p => Math.abs(p[2]) > 1e-4).map(p => [p[0], p[1], -p[2]])];
    const lin = (a, b, n) => { const q = []; for (let i = 0; i < n; i++) q.push([K.lerp(a[0], b[0], i / n), K.lerp(a[1], b[1], i / n), K.lerp(a[2], b[2], i / n)]); return q; };
    const low = K.loft(sec((x, k, cw, cy, sw, sy) => mir([[x, k, 0], ...lin([x, k + .02, .02], [x, cy, cw], 5), [x, cy + .03, cw + .05 * (cw > .1 ? 1 : 0)], ...lin([x, cy + .06, cw + .03], [x, sy - .24, K.lerp(cw, sw, .75)], 4), [x, sy - .24, 0]])));
    const top = K.loft(sec((x, k, cw, cy, sw, sy) => mir([[x, sy - .25, 0], [x, sy - .25, K.lerp(cw, sw, .74)], [x, sy - .06, sw * .985], [x, sy - .02, sw], [x, sy + .015, sw * .975], ...lin([x, sy + .03, sw * .9], [x, sy + .03 + .1 * K.clamp((x + .4) / 1.4, 0, 1) * Math.min(1, sw), .02], 6), [x, sy + .03 + .1 * K.clamp((x + .4) / 1.4, 0, 1) * Math.min(1, sw), 0]])));
    b.add(low, pc).add(top, wt); for (const s of [1, -1]) b.add(K.tube(sec((x, k, cw, cy, sw, sy) => [x, sy - .03, s * (sw + .01)], 30), .032, 80, 8), dk).add(K.tube([[.9, .84, s * .95], [1.4, 1.12, s * .86], [2.6, 1.24, s * .55], [3.35, 1.32, s * .16]], .02, 40, 8), al).add(K.tube([[3.35, 1.32, s * .16], [3.45, 1.31, 0]], .02, 6, 8), al);
    for (const s of [1, -1]) for (const [x, y, z] of [[1.4, 1.12, .86], [2.05, 1.19, .71], [2.7, 1.25, .52]]) K.rod(b, al, [x, y - .3, s * z], [x, y, s * z], .014, 8);
    // cockpit well, seats, dash and windscreen
    b.add(K.rbox(3.3, .04, 1.72, .02, 3), dk, [-1.35, .74, 0]).add(K.rbox(3.4, .1, .13, .045, 3), lt, [-1.35, .78, .92]).add(K.rbox(3.4, .1, .13, .045, 3), lt, [-1.35, .78, -.92]).add(K.rbox(.6, .3, 1.5, .1, 3), lt, [-2.55, .86, 0]).add(K.rbox(.16, .5, 1.5, .07, 3), lt, [-2.86, 1.06, 0], [0, 0, .16]);
    for (const s of [.42, -.42]) b.add(K.rbox(.52, .14, .5, .06, 3), lt, [-.95, .86, s]).add(K.rbox(.13, .6, .5, .06, 3), lt, [-1.22, 1.12, s], [0, 0, .18]); b.add(K.rbox(.4, .34, 1.66, .1, 3), wt, [.36, .9, 0], [0, 0, -.2]).add(K.rbox(.05, .16, .6, .02), dk, [.13, 1.02, .42], [0, 0, .3]).add(K.cyl(.012, .012, .3, 8), al, [0, .98, .42], [0, 0, 1.0]).add(new T.TorusGeometry(.16, .017, 10, 30), dk, [-.1, 1.05, .42], [0, Math.PI / 2, 0]);
    const wr = u => { const a = (u - .5) * 2.5; return [.05 + Math.cos(a) * .72, Math.sin(a) * .98]; }, rl = [], rh = []; for (let i = 0; i <= 24; i++) { const [x, z] = wr(i / 24); rl.push([x, .93, z]); rh.push([x - .32, 1.38 - .1 * Math.abs(i / 12 - 1), z * .92]); }
    b.add(K.tube(rh, .022, 50, 8), al).add(K.tube(rl, .022, 50, 8), al); for (const i of [0, 8, 16, 24]) K.rod(b, al, rl[i], rh[i], .016, 8); const P = [], I = []; rl.forEach((p, i) => { P.push(...p, ...rh[i]); if (i < 24) I.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); }); const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); wg.setIndex(I); wg.computeVertexNormals(); const gm = M.glass(0x3c5a70, .42).clone(); gm.side = T.DoubleSide; hullG.add(K.mesh(wg, gm, null, null, false));
    // outboard motor
    b.add(K.hull([[-4.25, .98, .14, .14, .2, 2.6], [-4.05, 1.0, .25, .24, .26, 3], [-3.6, 1.02, .27, .28, .28, 3], [-3.32, .96, .2, .18, .22, 2.6]], { along: 30, round: 32 }), dk).add(K.rbox(.5, .07, .56, .03), pc, [-3.78, .9, 0]).add(K.rbox(.3, 1.1, .16, .06, 3), M.satin(0x2a2f35), [-3.72, .25, 0]).add(K.rbox(.3, .3, .5, .05), al, [-3.4, .5, 0]).add(K.xlathe([[0, .3], [.09, .12], [.1, -.2], [.05, -.35], [0, -.36]], 20), M.satin(0x2a2f35), [-3.74, -.36, 0]);
    for (const s of [1, -1]) b.add(K.rbox(.12, .05, .06, .02), M.glow(s > 0 ? 0x1fd46a : 0xff2a22, 1.3), [3.0, 1.09, s * .3]); K.rod(b, al, [-3.05, .7, .7], [-3.05, 1.75, .7], .014); b.add(new T.SphereGeometry(.045, 12, 8), M.glow(0xfff1d0, 1.8), [-3.05, 1.78, .7]); b.build(hullG);
    const nt = K.canvasTex(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#' + color.toString(16).padStart(6, '0'); c.font = '800 118px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(num, w / 2, h / 2 + 6); }); hullG.add(K.mesh(new T.PlaneGeometry(1.1, .55).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: nt, transparent: true, roughness: .5 }), [1.65, .945, 0], null, false));
    const p = driver(); p.sit(.42); p.g.position.set(-1.05, .5, .42); p.g.scale.setScalar(.9); p.arms.forEach(a => { a.up.rotation.z = .85; a.fo.rotation.z = .6; }); hullG.add(p.g); g.add(hullG);
    return { g, hull: hullG };
  };
  /* Foam trail behind a boat. The pattern stays fixed in the water while the boat moves on. */
  LAB.wake = len => {
    const t = K.once('foam', () => K.canvasTex(1024, 256, (c, w, h) => { const r = K.rng(8); c.clearRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(255,255,255,${.1 + r() * .5})`; c.beginPath(); c.arc(r() * w, r() * h, 1 + r() * 6, 0, 7); c.fill(); } }, { repeat: [1, 1] }));
    const N = 40, P = [], U = [], I = [], C = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= 8; j++) { const u = i / N, v = j / 8 * 2 - 1; P.push(-u, 0, v * (.32 + u * .68)); U.push(-u, j / 8); C.push(1, 1, 1, Math.pow(1 - u, 1.4) * (.35 + .65 * Math.pow(Math.abs(v), 3)) * (Math.abs(v) > .99 ? 0 : 1) * (v * v < .15 ? 1.6 : 1)); if (i < N && j < 8) { const a = i * 9 + j; I.push(a, a + 1, a + 9, a + 1, a + 10, a + 9); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 4)); g.setIndex(I); g.computeVertexNormals(); const tx = t.clone(); tx.needsUpdate = true;
    const m = K.mesh(g, new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .25, map: tx, vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, roughness: .9 }), null, null, false); m.set = (L, w, dist) => { m.visible = L > .02; m.scale.set(Math.max(.01, L), 1, w); tx.repeat.x = L / len; tx.offset.x = (dist / len) % 1; }; return m;
  };
  LAB.buoy = (b, x, y, z, c, s = 1) => b.add(K.lathe([[0, -.12], [.16, -.1], [.2, 0], [.16, .1], [.09, .16], [.06, .42], [0, .42]], 24), M.paint(c), [x, y, z], [0, 0, 0], [s, s, s]).add(new T.TorusGeometry(.19, .035, 10, 28), M.satin(0xffffff), [x, y + .02 * s, z], [Math.PI / 2, 0, 0], [s, s, s]).add(new T.SphereGeometry(.05, 12, 10), M.glow(0xffe2ae, 1.8), [x, y + .46 * s, z], [0, 0, 0], [s, s, s]);
})();

/* ===== models/lift ===== */
/* Glass lift tower with cabin, cables, pulley and counterweight. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  LAB.lift = (H, CH, y0) => { // H: travel of the cabin, CH: cabin height, y0: cabin floor at the ground stop
    const g = new T.Group(), b = new K.Batch(), W = 1.3, D = 1.15, st = M.satin(0x20344c), al = M.metal(0xb9c0c6, .28), gl = M.glass(0xaed8e8, .13), top = y0 + H + CH + .35;
    b.add(K.rbox(1.9, .22, 1.85, .05), M.concrete(0xa7acae), [0, .11, 0]);
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.add(K.rbox(.08, top - .1, .08, .02), st, [sx * W / 2, (top + .1) / 2, sz * D / 2]);
    const n = 6; for (let i = 0; i <= n; i++) { const y = K.lerp(.25, top, i / n); for (const s of [1, -1]) b.add(K.rbox(W, .05, .05, .012), st, [0, y, -D / 2]).add(K.rbox(.05, .05, D, .012), st, [s * W / 2, y, 0]); if (i === 0 || i === n) b.add(K.rbox(W, .05, .05, .012), st, [0, y, D / 2]); }
    b.add(K.box(.012, top - .3, D - .1), gl, [W / 2, top / 2 + .1, 0]).add(K.box(.012, top - .3, D - .1), gl, [-W / 2, top / 2 + .1, 0]).add(K.box(W - .1, top - .3, .012), gl, [0, top / 2 + .1, -D / 2]);
    for (const s of [1, -1]) b.add(K.box(.03, top - .3, .05), al, [s * (W / 2 - .07), top / 2 + .1, -.05]); // guide rails
    b.add(K.rbox(W + .3, .1, D + .3, .035), st, [0, top + .04, 0]).add(K.box(W + .1, .03, .02), M.glow(0xffc20e, .9), [0, top + .04, D / 2 + .156], [0, 0, 0], [1, 1, 1], true); for (const s of [1, -1]) b.add(K.rbox(.05, .42, .3, .02), st, [s * .16, top + .3, -.16]); b.build(g);
    const wh = new T.Group(), q = new K.Batch(); q.add(K.xlathe([[.04, -.1], [.2, -.1], [.235, -.08], [.2, -.03], [.2, .03], [.235, .08], [.2, .1], [.04, .1]], 40), M.metal(0xc9a24a, .3)); for (let i = 0; i < 5; i++) q.add(K.cyl(.028, .028, .21, 12).rotateZ(Math.PI / 2), M.dark(), [0, Math.cos(i * 1.257) * .12, Math.sin(i * 1.257) * .12]); q.add(K.cyl(.03, .03, .4, 16).rotateZ(Math.PI / 2), al).build(wh); wh.position.set(0, top + .4, -.16); g.add(wh);
    const cab = new T.Group(), c = new K.Batch(), cw = .98, cd = .8; c.add(K.rbox(cw + .06, .07, cd + .06, .02), st).add(K.rbox(cw + .06, .08, cd + .06, .025), st, [0, CH, 0]).add(K.box(cw - .1, .012, cd - .1), M.glow(0xfff1d0, 1.6), [0, CH - .046, 0], [0, 0, 0], [1, 1, 1], true).add(K.box(cw, .008, cd), M.wood(), [0, .04, 0]);
    for (const sx of [1, -1]) for (const sz of [1, -1]) c.add(K.rbox(.04, CH, .04, .012), al, [sx * cw / 2, CH / 2, sz * cd / 2]); c.add(K.cyl(.014, .014, cw - .05, 10).rotateZ(Math.PI / 2), al, [0, .42, -cd / 2 + .05]).add(K.box(cw - .04, CH - .1, .012), M.satin(0xd9e2ea), [0, CH / 2, -cd / 2]).add(K.rbox(.12, .26, .02, .008), M.dark(), [.34, .55, -cd / 2 + .02]).add(K.box(.07, .05, .006), M.glow(0x57c1ff, 1.3), [.34, .62, -cd / 2 + .032]); for (let i = 0; i < 4; i++) c.add(K.zcyl(.013, .013, .008, 12), M.glow(0xffc20e, .8), [.32 + (i % 2) * .04, .54 - (i >> 1) * .04, -cd / 2 + .032]);
    for (const s of [1, -1]) c.add(K.box(.01, CH - .1, cd - .05), M.glass(0xaed8e8, .16), [s * cw / 2, CH / 2, 0]); c.add(K.rbox(.3, .07, .1, .02), st, [0, CH + .06, .0]); c.build(cab); g.add(cab);
    const pp = LAB.cast.student(); pp.g.scale.setScalar(.45); pp.g.rotation.y = -.9; pp.g.position.set(-.12, .045, .02); pp.g.traverse(o => { o.castShadow = false; }); cab.add(pp.g);
    const cwt = new T.Group(), w = new K.Batch(); for (let i = 0; i < 5; i++) w.add(K.rbox(.62, .1, .1, .012), M.metal(0x6d757c, .45), [0, i * .11, 0]); w.add(K.rbox(.7, .04, .13, .01), M.satin(0xdc143c), [0, .54, 0]).add(K.rbox(.7, .04, .13, .01), M.satin(0xdc143c), [0, -.08, 0]).build(cwt); cwt.position.z = -.49; g.add(cwt);
    const cb = [-.05, .05].map(x => { const a = K.mesh(new T.CylinderGeometry(.009, .009, 1, 6), al, [x, 0, 0], null, false), e = K.mesh(new T.CylinderGeometry(.009, .009, 1, 6), al, [x, 0, -.4], null, false); g.add(a, e); return [a, e]; });
    return { g, cab, top, set: u => { const y = y0 + u, yc = y0 + .4 + H - u; cab.position.y = y; cwt.position.y = yc; wh.rotation.x = -u / .2; for (const [a, e] of cb) { const t = top + .4; a.position.y = (t + y + CH) / 2; a.scale.y = t - y - CH; e.position.y = (t + yc + .54) / 2; e.scale.y = t - yc - .54; } } }; // the counterweight goes down by the same distance as the cabin goes up
  };
})();

/* ===== models/moon ===== */
/* Moon buggy with astronaut (3.2 m long, facing +x), lander and lunar ground. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  const foil = c => K.once('foil' + c, () => { const n = K.canvasTex(256, 256, (g, w, h) => { const r = K.rng(12); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const v = r() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.beginPath(); const x = r() * w, y = r() * h; for (let k = 0; k < 4; k++) g.lineTo(x + (r() - .5) * 70, y + (r() - .5) * 70); g.fill(); } }, { data: true, repeat: [2, 2] }); return new T.MeshStandardMaterial({ color: c, metalness: 1, roughness: .3, bumpMap: n, bumpScale: .03 }); });
  LAB.astronaut = () => {
    const p = LAB.person({ skin: 0xdfe4e8, hair: 0x17110e, top: 0xf0f2f4, bottom: 0xe6e9ec, shoes: 0xc3c9cd }), w = M.satin(0xf4f6f8), b = new K.Batch(), h = new T.Group();
    b.add(new T.SphereGeometry(.185, 36, 26), w, [0, .11, 0]).add(new T.SphereGeometry(.19, 36, 18, Math.PI * .66, Math.PI * .68, Math.PI * .24, Math.PI * .4), K.once('visorgold', () => new T.MeshPhysicalMaterial({ color: 0xd99a2b, metalness: 1, roughness: .08, clearcoat: 1 })), [.006, .11, 0]).add(new T.TorusGeometry(.13, .028, 10, 30), M.metal(0xb9c0c6, .3), [0, -.05, 0], [Math.PI / 2, 0, 0]).build(h); p.head.add(h);
    const q = new K.Batch(), k = new T.Group(); q.add(K.rbox(.22, .56, .42, .05, 3), w, [-.24, .32, 0]).add(K.rbox(.06, .12, .2, .02), M.satin(0x7d8894), [.15, .33, 0]).add(K.rbox(.02, .05, .05, .01), M.satin(0xdc143c), [.185, .35, -.05]).add(K.rbox(.02, .05, .05, .01), M.satin(0x1f74d6), [.185, .35, .05]); for (const s of [1, -1]) q.add(K.tube([[-.18, .15, s * .16], [0, .1, s * .2], [.14, .28, s * .09]], .02, 20, 8), M.satin(0x9aa5b0)).add(K.rbox(.1, .06, .02, .006), M.satin(0xdc143c), [0, .47, s * .25]); q.build(k); p.chest.add(k); return p;
  };
  LAB.moonBuggy = () => {
    const g = new T.Group(), b = new K.Batch(), up = new T.Group(), al = M.metal(0xc3c9cd, .3), gd = foil(0xd9a441), dk = M.dark(), wh = []; g.add(up);
    b.add(K.rbox(2.9, .07, 1.2, .03), al, [0, .62, 0]).add(K.rbox(2.6, .16, .9, .05, 3), M.satin(0x55616d), [0, .54, 0]); for (const z of [-.6, .6]) b.add(K.cyl(.035, .035, 2.9, 14).rotateZ(Math.PI / 2), al, [0, .68, z]);
    b.add(K.rbox(.62, .3, 1.1, .05, 3), gd, [1.12, .82, 0]).add(K.rbox(.7, .46, 1.14, .05, 3), gd, [-1.08, .9, 0]).add(K.rbox(.5, .22, .5, .03), M.satin(0xf4f6f8), [-1.1, 1.24, .22]).add(K.rbox(.3, .3, .3, .03), M.satin(0xe8590c), [-1.1, 1.26, -.3]);
    for (const z of [.34, -.34]) { b.add(K.rbox(.5, .05, .5, .02), M.cloth(0xe6e2d6), [-.12, .86, z]).add(K.rbox(.05, .62, .5, .02), M.cloth(0xe6e2d6), [-.42, 1.16, z], [0, 0, .16]); for (const d of [-.22, .22]) K.rod(b, al, [-.12 + d, .64, z + .2], [-.12 + d, .86, z + .2], .018); } b.add(K.rbox(.12, .3, .4, .03), M.satin(0x39424c), [.62, 1.12, 0], [0, 0, .35]).add(K.box(.01, .16, .26), M.glow(0x57c1ff, .9), [.556, 1.15, 0], [0, 0, .35]); K.rod(b, al, [.7, .7, 0], [.63, 1.0, 0], .03); K.rod(b, dk, [.3, .8, 0], [.3, 1.06, 0], .02); b.add(new T.SphereGeometry(.04, 14, 10), dk, [.3, 1.08, 0]);
    // dish antenna and camera mast
    K.rod(b, al, [1.2, .95, .35], [1.2, 2.2, .35], .025); const dish = K.lathe([[0, 0], [.2, .02], [.38, .09], [.52, .2], [.5, .2], [.36, .11], [.18, .04], [0, .02]], 44); b.add(dish, foil(0xe2c26a), [1.2, 2.24, .35], [.35, 0, -.5]); K.rod(b, al, [1.2, 2.24, .35], [1.37, 2.5, .45], .012); b.add(new T.SphereGeometry(.045, 12, 10), M.satin(0xf4f6f8), [1.37, 2.5, .45]); K.rod(b, al, [1.3, .95, -.4], [1.3, 1.6, -.4], .02); b.add(K.rbox(.28, .17, .17, .03), M.satin(0xf4f6f8), [1.32, 1.68, -.4]).add(K.xlathe([[0, 0], [.06, 0], [.065, .07], [.05, .07], [0, .04]], 20), dk, [1.46, 1.68, -.4]);
    for (const x of [-1.12, 1.12]) for (const s of [1, -1]) { b.add(K.tube([[x - .45, .82, s * .92], [x - .25, 1.0, s * .92], [x + .25, 1.0, s * .92], [x + .45, .82, s * .92]], .02, 24, 8), al).add(K.rbox(.62, .03, .3, .012), M.paint(0xe8590c), [x, 1.0, s * .92]); K.rod(b, al, [x, .6, s * .5], [x, .42, s * .8], .035); K.rod(b, al, [x + .1, .7, s * .5], [x, .5, s * .8], .02); }
    b.build(up); const p = LAB.astronaut(); p.sit(.42); p.g.position.set(-.16, .4, .34); p.arms.forEach(a => { a.up.rotation.z = .7; a.fo.rotation.z = .55; }); up.add(p.g);
    const wq = K.once('moonwheel', () => { const q = new K.Batch(), R = .41, m = M.metal(0xaab2b8, .38); for (const z of [-.12, 0, .12]) q.add(new T.TorusGeometry(R - .012 - Math.abs(z) * .16, .012, 8, 48), m, [0, 0, z]); q.add(K.zcyl(R - .035, R - .035, .24, 40), M.satin(0x6f7880)); for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; q.add(K.rbox(.035, .1, .29, .008), M.satin(0xd0d6da), [Math.cos(a) * (R - .012), Math.sin(a) * (R - .012), 0], [(i % 2 ? .35 : -.35) * 0, 0, a]); } for (const s of [1, -1]) { q.add(K.zlathe([[0, 0], [.1, 0], [.14, .02], [.3, -.03], [.32, 0], [.14, .05], [0, .06]], 36), gd, [0, 0, s > 0 ? .1 : -.13]); for (let i = 0; i < 6; i++) q.add(K.zcyl(.035, .035, .02, 12), dk, [Math.cos(i * 1.047) * .21, Math.sin(i * 1.047) * .21, s * .135]); } return q; });
    for (const x of [-1.12, 1.12]) for (const s of [1, -1]) { const o = wq.build(new T.Group()); o.position.set(x, .41, s * .92); g.add(o); wh.push(o); }
    return { g, up, roll: d => wh.forEach(o => { o.rotation.z = -d / .41; }) };
  };
  LAB.lander = () => {
    const g = new T.Group(), b = new K.Batch(), gd = foil(0xd99a2b), gy = M.metal(0xaeb6bd, .42), dk = M.dark(), al = M.metal(0xc3c9cd, .3);
    const oct = (r, h, m, y) => { const p = []; for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; p.push([Math.cos(a) * r, Math.sin(a) * r]); } b.add(K.extrude(p, h, .04).rotateX(Math.PI / 2), m, [0, y, 0]); }; oct(2.1, 1.5, gd, 2.0); oct(2.16, .1, dk, 1.24); oct(2.16, .1, gy, 2.76); b.add(K.lathe([[.3, 1.2], [.34, .95], [.6, .55], [.75, .35], [.72, .35], [.3, .95]], 36), M.metal(0x6d6259, .4));
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), P = (r, y, d = 0) => [c * r - s * d, y, s * r + c * d]; K.rod(b, gd, P(1.9, 2.6), P(3.1, .15), .09, 14); for (const d of [-.7, .7]) K.rod(b, al, P(1.95, 1.4, d), P(2.7, .95), .045); b.add(K.lathe([[0, .1], [.3, .08], [.48, .0], [.46, -.05], [0, -.02]], 28), gd, P(3.12, .08)); }
    for (let i = 0; i < 9; i++) K.rod(b, al, [-.2 + 2.05 + i * .1, 2.4 - i * .24, -.22], [-.2 + 2.05 + i * .1, 2.4 - i * .24, .22], .018); for (const z of [-.22, .22]) K.rod(b, al, [1.85, 2.45, z], [2.75, .3, z], .025);
    b.add(K.rbox(2.2, 1.7, 2.0, .35, 4), gy, [0, 3.65, 0]).add(K.xlathe([[0, 0], [.95, 0], [.95, 1.1], [.8, 1.25], [0, 1.25]], 36), gy, [.5, 3.75, 0]).add(K.rbox(.7, .9, .9, .15, 3), gd, [-1.3, 3.5, 0]).add(K.rbox(.1, .85, .7, .06), dk, [1.76, 3.45, 0]); for (const s of [1, -1]) { b.add(K.extrude([[-.28, -.2], [.25, .25], [.25, -.25]], .04, .012), M.glass(0x101820, .95), [1.76, 4.15, s * .48], [0, Math.PI / 2, 0]); b.add(new T.SphereGeometry(.42, 24, 18), gd, [-.3, 3.5, s * 1.15]); for (const x of [-1, 1]) b.add(K.box(.18, .18, .18), dk, [x * .95, 4.1, s * 1.15]).add(K.xlathe([[.03, 0], [.09, .18], [.08, .18], [.02, 0]], 14), al, [x * 1.05, 4.1, s * 1.15], [0, x < 0 ? Math.PI : 0, 0]); }
    b.add(K.cyl(.45, .55, .3, 28), gy, [0, 4.65, 0]).add(K.lathe([[0, 0], [.3, .04], [.5, .16], [.48, .16], [0, .05]], 28), M.satin(0xf4f6f8), [-.6, 5.1, .4], [.6, 0, .5]); K.rod(b, al, [-.6, 4.5, .4], [-.6, 5.1, .4], .03); K.rod(b, al, [.5, 4.5, -.5], [.5, 5.7, -.5], .015); return b.build(g);
  };
  /* Dusty ground with craters. Flat along the driving line. */
  LAB.lunar = (L, z0, z1, lane) => {
    const D = z1 - z0, g = new T.PlaneGeometry(L, D, 220, 100).rotateX(-Math.PI / 2), p = g.attributes.position, r = K.rng(21), cr = []; for (let i = 0; i < 46; i++) cr.push([(r() - .5) * L, z0 + r() * D, .12 + Math.pow(r(), 2.4) * .5]);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) + (z0 + z1) / 2; p.setZ(i, z); let y = .025 * Math.sin(x * 2.1 + z) + .02 * Math.sin(x * 4.7 - z * 3.1); for (const [cx, cz, R] of cr) { const d = Math.hypot(x - cx, z - cz) / R; if (d < 1.6) y += R * (d < 1 ? (.26 * d * d - .18) : .08 * Math.pow(1 - (d - 1) / .6, 2)); } const k = K.smooth((Math.abs(z - lane) - .45) / .5), e = K.smooth(Math.min(L / 2 - Math.abs(x), z1 - z, z - z0) / .25); p.setY(i, y * k * e); }
    g.computeVertexNormals(); K.metricUV(g); return K.mesh(g, K.once('dust', () => new T.MeshStandardMaterial({ color: 0x82817e, roughness: 1, bumpMap: K.canvasTex(256, 256, (c, w, h) => { const q = K.rng(5); c.fillStyle = '#777'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = q() * 255 | 0; c.fillStyle = `rgba(${v},${v},${v},.6)`; const s = 1 + q() * 3; c.fillRect(q() * w, q() * h, s, s); } }, { data: true, repeat: [.7, .7] }), bumpScale: .02 })));
  };
})();

/* ===== models/drone ===== */
/* Delivery quadcopter, 1 m between rotor axes, facing +x, and a flag for the target. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  LAB.drone = () => {
    const g = new T.Group(), b = new K.Batch(), wt = M.paint(0xf1f4f8), bl = M.paint(0x0b4fb3), dk = M.dark(), al = M.metal(0xb9c0c6, .28), cf = M.satin(0x1b1f24), rot = [];
    b.add(K.hull([[-.34, .02, .07, .05, .05, 2.6], [-.24, .02, .14, .09, .07, 2.8], [0, .02, .17, .11, .08, 3], [.2, .015, .14, .085, .07, 2.8], [.33, 0, .07, .04, .045, 2.4], [.36, 0, .03, .02, .02, 2]], { along: 50, round: 44 }), wt).add(K.hull([[-.2, .1, .05, .04, .04, 2.4], [-.05, .115, .1, .045, .04, 2.6], [.16, .085, .07, .03, .04, 2.4]], { along: 24, round: 28 }), bl);
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const a = [sx * .13, .03, sz * .11], e = [sx * .5, .09, sz * .5]; K.rod(b, cf, a, e, .024, 16); b.add(K.cyl(.05, .058, .1, 28), dk, [e[0], .13, e[2]]).add(K.cyl(.052, .052, .02, 28), M.metal(0xc9a24a, .3), [e[0], .165, e[2]]).add(new T.SphereGeometry(.022, 12, 10), M.glow(sx > 0 ? 0x1fd46a : 0xff2a22, 1.8), [e[0], .055, e[2]]); b.add(new T.TorusGeometry(.32, .013, 8, 60), cf, [e[0], .2, e[2]], [Math.PI / 2, 0, 0]); for (let i = 0; i < 3; i++) K.rod(b, cf, [e[0], .14, e[2]], [e[0] + Math.cos(i * 2.09) * .32, .2, e[2] + Math.sin(i * 2.09) * .32], .007, 6);
      const r = new T.Group(), q = new K.Batch(); for (const s of [0, Math.PI]) q.add(K.wing({ c0: .055, c1: .028, span: .29, t0: .1, pitch: .28 }), sx > 0 ? M.satin(0xffc20e) : cf, [s ? -.018 : .018, 0, 0], [0, s, 0]); q.add(K.cyl(.02, .03, .03, 16), al).build(r); r.position.set(e[0], .195, e[2]); const disc = K.mesh(new T.CircleGeometry(.3, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x8fa3b8, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide }), [e[0], .2, e[2]], null, false); g.add(r, disc); r.dir = sx * sz; rot.push(r);
    }
    // landing gear, camera and parcel
    for (const s of [1, -1]) { b.add(K.tube([[.22, -.36, s * .27], [.2, -.37, s * .27], [-.2, -.37, s * .27], [-.25, -.35, s * .27]], .013, 20, 10), cf); for (const x of [-.13, .13]) K.rod(b, cf, [x, -.03, s * .1], [x, -.37, s * .27], .011, 10); }
    b.add(K.rbox(.3, .22, .28, .012, 3), M.satin(0xb98a55), [0, -.2, 0]).add(K.box(.05, .224, .284), M.satin(0xe6d3b0), [0, -.2, 0]).add(K.rbox(.34, .025, .3, .008), dk, [0, -.075, 0]).add(new T.SphereGeometry(.045, 24, 18), dk, [.3, -.06, 0]).add(K.xlathe([[0, .03], [.02, .026], [.026, 0]], 20), M.glass(0x6fb7ff, .85), [.33, -.065, 0]); K.rod(b, al, [-.2, .1, 0], [-.24, .26, 0], .008);
    b.build(g); return { g, spin: t => rot.forEach(r => { r.rotation.y = r.dir * t * 23; }) };
  };
  LAB.pad = (b, x, y, z, c) => b.add(K.cyl(.62, .66, .07, 56), M.satin(0x20344c), [x, y + .035, z]).add(new T.TorusGeometry(.5, .022, 8, 60), M.glow(c, .9), [x, y + .075, z], [Math.PI / 2, 0, 0]).add(K.box(.07, .008, .42), M.satin(0xffffff), [x - .15, y + .075, z]).add(K.box(.07, .008, .42), M.satin(0xffffff), [x + .15, y + .075, z]).add(K.box(.3, .008, .07), M.satin(0xffffff), [x, y + .075, z]);
})();

/* ===== tabs/1-draw ===== */
/* Tab 1: a tram drives, waits and drives again while its distance-time graph is drawn. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, SC = .2, X0 = -6, T1 = 4;
  LAB.tabs.push({
    nav: 'Draw a graph', title: 'Distance-time graph', table: true, tableTitle: 'Points on the graph', hold: 3.5,
    explain: 'A distance-time graph shows how far an object has moved at each moment. Time goes along the horizontal axis. Distance goes up the vertical axis.',
    params: [
      { key: 'a', type: 'range', label: 'Speed before the stop', min: 1, max: 7, step: 1, dec: 0, unit: 'm/s', def: 5, physical: true },
      { key: 'w', type: 'range', label: 'Waiting time at the stop', min: 0, max: 6, step: 2, dec: 0, unit: 's', def: 4, physical: true },
      { key: 'b', type: 'range', label: 'Speed after the stop', min: 1, max: 7, step: 1, dec: 0, unit: 'm/s', def: 7, physical: true },
      { key: 'time', type: 'time', label: 'Clock (drag to scrub)', min: 0, max: 14, step: .05, dec: 1, unit: 's' }
    ],
    reads: [{ k: 't', label: 'Time' }, { k: 'd', label: 'Distance', c: 'amber' }, { k: 'v', label: 'Speed now', c: 'cyan' }, { k: 'l', label: 'Line on the graph' }],
    steps: ['Press Start. The red bar beside the track and the red line on the graph grow together.', 'Watch the graph while the tram waits. What does the line do?', 'Drag the clock. Read the time and the distance at any point.', 'Make one speed larger. How does that part of the line change?'],
    remember: ['Each point on the graph tells you one time and the distance at that time.', 'A straight sloping line means steady speed.', 'A flat line means that the object is at rest.', 'The graph is not a picture of the road. This road is flat and straight.'],
    auto: [
      { set: { a: 5, w: 4, b: 7 }, say: 'Moving, waiting, moving: a sloping line, a flat line, a sloping line.' },
      { set: { a: 2, w: 2, b: 7 }, say: 'Slow at first, then fast: the second part is steeper.' },
      { set: { a: 4, w: 0, b: 4 }, say: 'Steady speed with no stop: one straight line.' }
    ],
    note: 'The tram starts and stops in an instant here, to keep the graph simple.',
    build() {
      const { scene, root } = LAB.engine.stage(18), b = new K.Batch(), L = 15.8;
      K.base(b, L, -3.2, 2.9, -.02); b.add(K.box(L - .1, .05, 1.5), M.asphalt(), [0, -.005, 1.1]).add(K.box(L - .1, .1, 1.1), M.concrete(0xb3b8bb), [0, .02, -.22]).add(K.box(L - .1, .06, 2.3), M.grass(), [0, 0, -1.95]).add(K.box(L - .1, .07, .95), M.concrete(0xb3b8bb), [0, 0, 2.32]);
      for (const s of [-1, 1]) b.add(K.box(L - .1, .02, .022), M.metal(0xc3c9cd, .25), [0, .024, 1.1 + s * .152]).add(K.box(L - .1, .008, .02), M.satin(0xf2f4f6), [0, .024, 1.1 + s * .62]);
      b.build(root); const st = new T.Group(), sb = new K.Batch(); for (const x of [-7.3, 7.2]) LAB.lamp(sb, x / SC, .3, -2.2, 1, 5); LAB.bench(sb, -35.5, .35, -2.4); LAB.bench(sb, 34, .35, -2.4); sb.build(st); st.scale.setScalar(SC); root.add(st); root.add(LAB.trees([[-7.3, .02, -2.3, .48], [7.25, .02, -2.4, .5], [-7.1, .02, -1.4, .34], [7.4, .02, -1.35, .36]], 9));
      const stop = new T.Group(), pb = new K.Batch(); LAB.busStop(pb, 0, 0, 0); pb.build(stop); [[LAB.cast.student, -2.6, .5, .4], [LAB.cast.observer, .3, .55, .2], [LAB.cast.passenger, 2.3, .35, -.5]].forEach(([f, x, z, r]) => { const p = f(); p.g.position.set(x, 0, z); p.g.rotation.y = -Math.PI / 2 + r; stop.add(p.g); }); stop.scale.setScalar(SC); stop.position.set(0, .07, -.12); root.add(stop);
      const ch = LAB.chart({ W: 12.6, H: 4.5, tm: 14, ts: 2, vm: 60, vs: 10, name: 'Distance', unit: 'm', color: K.DIST, leg: .5, minor: [1, 10] }); ch.g.position.set(0, .55, -1.95); root.add(ch.g);
      const rl = LAB.ruler(X0, X0 + 60 * SC, 60, 10); rl.position.y = .03; rl.position.z = 2.72; root.add(rl);
      const tr = LAB.tram(); tr.g.scale.setScalar(SC); tr.g.position.set(X0, .03, 1.1); root.add(tr.g); const bar = K.bar(K.DIST, X0, .43, 2.36), ptr = K.mesh(K.box(.03, .02, .8), M.glow(K.DIST, .8), [0, .035, 1.83], null, false); root.add(bar, ptr);
      const ln = ch.line(K.DIST, .055), bd = ch.bead(K.DIST), dots = []; for (let i = 0; i <= 7; i++) dots.push(ch.dot(K.DIST, .09));
      const s = LAB.timed({
        scene, root, cam: { target: [0, 2.15, -.4], dir: [0, .36, 1], w: 16, h: 7.4, min: .28, max: 1.3, floor: .2, wNarrow: 13.8 }, tmax: 12,
        d: (t = s.t) => { const { a, w, b } = s.P; return a * Math.min(t, T1) + b * K.clamp(t - T1 - w, 0, 4); }, ph: (t = s.t) => t < T1 - 1e-6 ? 0 : t < T1 + s.P.w - 1e-6 ? 1 : 2, v: () => s.done || !s.t ? 0 : [s.P.a, 0, s.P.b][s.ph()],
        reset() { s.tmax = 8 + s.P.w; stop.position.x = X0 + s.P.a * T1 * SC; stop.visible = s.P.w > 0; s.restart(); },
        sync() { const d = s.d(); tr.g.position.x = ptr.position.x = X0 + d * SC; tr.roll(d); bar.len(d * SC); ln.draw(s.d, s.t, [T1, T1 + s.P.w]); bd.put(s.t, d); dots.forEach((o, i) => { o.visible = i * 2 <= s.t + 1e-6; o.put(i * 2, s.d(i * 2)); }); },
        clock: () => 't = ' + F(s.t) + ' s',
        read() {
          const { a, w, b } = s.P, p = s.ph(), rw = []; for (let t = 0; t <= s.tmax; t += 2) rw.push(t <= s.t + 1e-6 ? [t + ' s', F(s.d(t), 0) + ' m', t ? F(s.d(t) - s.d(t - 2), 0) + ' m' : '-'] : [t + ' s', '…', '…']);
          const vd = !s.t ? ['info', 'Start: 0 s, 0 m', 'The first point is where both axes meet.'] : s.done ? ['info', `${F(s.d(), 0)} m in ${s.tmax} s`, w ? `The line is flat for ${w} s. That is the waiting time.` : a === b ? 'One straight line: the speed was the same all the way.' : 'The line bends where the speed changes.'] : p === 1 ? ['rest', 'Flat line: at rest', 'Time goes on, but the distance stays the same.'] : ['info', 'Sloping line: moving', `The distance grows by ${p ? b : a} m in every second.`];
          return { r: { t: F(s.t) + ' s', d: F(s.d()) + ' m', v: F(s.v()) + ' m/s', l: !s.t ? 'not started' : s.done ? 'complete' : p === 1 ? 'flat' : 'sloping up' }, verdict: vd, table: { head: ['Time', { t: 'Distance', c: 'amber' }, 'Moved in 2 s'], rows: rw } };
        }
      });
      s.labels = [{ cls: 'amber', text: () => F(s.t) + ' s, ' + F(s.d()) + ' m', at: v => ch.at(v, s.t, s.d(), .1), lift: 16, pr: 4 }, { text: () => 'Tram ' + F(s.d(), 0) + ' m', at: v => v.set(tr.g.position.x, 1.02, 1.1), lift: 8, pr: 3 }];
      return s;
    }
  });
})();

/* ===== tabs/2-slope ===== */
/* Tab 2: two boats with steady speeds. The slope of each line is the speed of the boat. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, SC = .12, X0 = -6, TM = 10, BS = .25, Z = [.15, 1.35], COL = [K.VEL, 0xe8590c];
  LAB.tabs.push({
    nav: 'Slope is speed', title: 'The slope shows the speed', table: true, tableTitle: 'Slope of each line', hold: 3.5,
    explain: 'The steeper the line on a distance-time graph, the greater the speed. The slope is the rise divided by the run: the change in distance divided by the time taken.',
    params: [
      { key: 'a', type: 'range', label: 'Speed of boat A', min: 2, max: 10, step: 1, dec: 0, unit: 'm/s', def: 9, physical: true },
      { key: 'b', type: 'range', label: 'Speed of boat B', min: 2, max: 8, step: 1, dec: 0, unit: 'm/s', def: 4, physical: true },
      { key: 'h', type: 'choice', label: 'Boat B starts at', def: 20, physical: true, options: [{ v: 0, label: '0 m' }, { v: 20, label: '20 m' }] },
      { key: 'w', type: 'choice', label: 'Slope triangle on', def: 'a', physical: false, options: [{ v: 'a', label: 'Boat A' }, { v: 'b', label: 'Boat B' }] },
      { key: 'r', type: 'range', label: 'Run of the triangle', min: 2, max: 8, step: 1, dec: 0, unit: 's', def: 4, physical: false },
      { key: 'time', type: 'time', label: 'Clock (drag to scrub)', min: 0, max: 10, step: .05, dec: 1, unit: 's' }
    ],
    reads: [{ k: 'a', label: 'Boat A: distance' }, { k: 'b', label: 'Boat B: distance' }, { k: 'rise', label: 'Rise of the triangle', c: 'amber' }, { k: 'run', label: 'Run of the triangle' }],
    steps: ['Press Start. Which line is steeper? Which boat is faster?', 'Read the gold triangle. Divide the rise by the run.', 'Change the run of the triangle. Does the slope change?', 'Start boat B at 20 m. What happens where the lines cross?'],
    remember: ['Slope of a distance-time graph = speed.', 'Slope = change in distance ÷ time taken. Its unit is m/s.', 'On a straight line, every triangle gives the same slope.', 'Where two lines cross, the objects are at the same distance at the same time.'],
    auto: [
      { set: { a: 9, b: 4, h: 20, w: 'a', r: 4 }, say: 'Boat A starts behind, but its line is steeper. It catches boat B.' },
      { set: { a: 6, b: 6, h: 20, w: 'b', r: 5 }, say: 'Equal speeds: the lines are parallel and never meet.' },
      { set: { a: 3, b: 8, h: 0, w: 'b', r: 8 }, say: 'Same start: the faster boat has the steeper line.' }
    ],
    note: 'Both speeds are steady. Distance is measured from the start line. The boats are drawn 2 times larger than the distance scale.',
    build() {
      const { scene, root } = LAB.engine.stage(18), b = new K.Batch(), L = 15.8;
      K.base(b, L, -3.2, 3.1, -.3); for (const z of [-3.15, 3.05]) b.add(K.rbox(L, .34, .1, .03), M.satin(0x0a3058), [0, -.17, z]); for (const x of [-1, 1]) b.add(K.rbox(.1, .34, 6.3, .03), M.satin(0x0a3058), [x * (L / 2 - .05), -.17, -.05]);
      const wt = K.canvasTex(256, 256, (c, w, h) => { const im = c.createImageData(w, h), q = [[1, 2, .3], [3, -1, 1.7], [-2, 4, 4], [5, 3, 2.2], [4, -6, 5.1], [8, 5, .9], [-7, 9, 3.3]]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (const [a, d, p] of q) v += Math.sin((a * x / w + d * y / h) * 2 * Math.PI + p) / Math.sqrt(Math.abs(a) + Math.abs(d)); const k = 128 + v * 34, i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = k; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }, { data: true, repeat: [7, 2.8] });
      root.add(K.mesh(new T.PlaneGeometry(L - .1, 6.1).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ color: 0x0c4f86, roughness: .22, metalness: .05, clearcoat: 1, clearcoatRoughness: .08, bumpMap: wt, bumpScale: .018, envMapIntensity: .7 }), [0, -.02, -.05], null, false));
      for (let m = 0; m <= 100; m += 20) for (const z of [-.5, .75]) LAB.buoy(b, X0 + m * SC, -.02, z, m % 100 ? 0xe8590c : 0xdc143c, .62); for (const x of [-6.4, 6.4]) b.add(K.rbox(1.6, .09, 1.5, .02), M.wood(), [x, .1, -1.95]); for (const x of [-7, -5.8, 5.8, 7]) for (const z of [-2.55, -1.35]) b.add(K.cyl(.06, .06, .5, 14), M.bark(), [x, -.02, z]); b.build(root);
      const ch = LAB.chart({ W: 12.6, H: 4.5, tm: 10, ts: 1, vm: 100, vs: 20, name: 'Distance', unit: 'm', color: K.DIST, leg: .45 }); ch.g.position.set(0, .55, -1.95); root.add(ch.g); const rl = LAB.ruler(X0, X0 + 12, 100, 20); rl.position.set(0, .02, 2.72); root.add(rl);
      const bt = [LAB.speedboat(COL[0], LAB.cast.friend, 'A'), LAB.speedboat(COL[1], LAB.cast.walker, 'B')], wk = bt.map((o, i) => { o.g.scale.setScalar(BS); o.g.position.z = Z[i]; root.add(o.g); const w = LAB.wake(1.6); w.position.set(0, -.004 + i * .002, Z[i]); root.add(w); return w; });
      const tri = ch.tri(), ln = COL.map(c => ch.line(c, .055)), bd = COL.map(c => ch.bead(c));
      const s = LAB.timed({
        scene, root, cam: { target: [0, 2.1, -.3], dir: [0, .38, 1], w: 16, h: 7.4, min: .28, max: 1.3, floor: .2, wNarrow: 13.8 }, tmax: TM,
        v: i => i ? s.P.b : s.P.a, d: (i, t = s.t) => (i ? s.P.h : 0) + s.v(i) * t, i: () => s.P.w === 'a' ? 0 : 1, tri: () => s.t >= 1 + s.P.r - 1e-6, meet: () => { const q = s.P.h / (s.P.a - s.P.b); return s.P.h && q > 0 && q <= TM ? q : null; },
        reset() { s.tmax = TM; s.restart(); },
        sync() {
          bt.forEach((o, i) => { const d = s.d(i), v = s.v(i), run = s.t > 0 && !s.done, x = X0 + d * SC; o.g.position.x = x; o.hull.rotation.z = run ? .012 * v : .01; o.hull.position.y = .02 + Math.sin(s.t * 3.1 + i * 2) * .03 + (run ? .012 * v : 0); o.hull.rotation.x = Math.sin(s.t * 1.7 + i) * .025; wk[i].position.x = x - .72; wk[i].set(Math.min(v * s.t * SC, v * .27), .42, v * s.t * SC); ln[i].draw(t => s.d(i, t), s.t); bd[i].put(s.t, d, i === s.i()); });
          wt.offset.set(s.t * .012, s.t * .02); if (s.tri()) { const i = s.i(); tri.put(1, s.d(i, 1), 1 + s.P.r, s.d(i, 1 + s.P.r)); } else tri.hide();
        },
        clock: () => 't = ' + F(s.t) + ' s',
        read() {
          const i = s.i(), v = s.v(i), r = s.P.r, on = s.tri(), m = s.meet(), N = 'AB'[i], row = k => on ? ['Boat ' + 'AB'[k], F(s.v(k) * r, 0) + ' m', r + ' s', F(s.v(k)) + ' m/s'] : ['Boat ' + 'AB'[k], '…', '…', '…'];
          const more = !m ? s.P.a === s.P.b ? s.P.h ? 'Equal slopes: the lines stay the same distance apart.' : 'Equal slopes and the same start: one line covers the other.' : 'The steeper line belongs to the faster boat.' : s.t >= m ? `The lines crossed at ${F(m)} s, ${F(s.d(0, m), 0)} m. There boat A caught boat B.` : 'The lines will cross where boat A catches boat B.';
          return { r: { a: F(s.d(0)) + ' m', b: F(s.d(1)) + ' m', rise: on ? F(v * r, 0) + ' m' : '…', run: on ? r + ' s' : '…' }, verdict: on ? ['info', `Boat ${N}: ${F(v * r, 0)} m ÷ ${r} s = ${v} m/s`, more] : ['info', 'Slope = rise ÷ run', `The triangle appears at ${1 + r} s.`], table: { head: ['Line', { t: 'Rise', c: 'amber' }, 'Run', { t: 'Slope = speed', c: 'cyan' }], rows: [row(0), row(1)] } };
        }
      });
      s.labels = [0, 1].map(i => ({ text: () => 'AB'[i] + (innerWidth < 520 ? '' : ': ' + s.v(i) + ' m/s'), at: v => v.set(bt[i].g.position.x, .52, Z[i]), lift: i ? 2 : 6, pr: 3 - i })).concat([0, 1].map(i => ({ text: () => s.t > .6 && !(i && s.P.a === s.P.b && !s.P.h) ? i || s.P.a !== s.P.b || s.P.h ? 'AB'[i] : 'A and B' : '', at: v => ch.at(v, s.t, s.d(i), .1), lift: 12, pr: 2 })), [{ cls: 'amber', text: () => s.tri() ? 'rise ' + F(s.v(s.i()) * s.P.r, 0) + ' m' : '', at: v => ch.at(v, 1 + s.P.r, s.d(s.i(), 1 + s.P.r / 2)).add(new T.Vector3(.62, 0, 0)), lift: -10, pr: 5 }, { text: () => s.tri() ? 'run ' + s.P.r + ' s' : '', at: v => ch.at(v, 1 + s.P.r / 2, s.d(s.i(), 1)), lift: -28, pr: 5 }]);
      return s;
    }
  });
})();

/* ===== tabs/3-curves ===== */
/* Tab 3: three motions cover the same distance in the same time. Only the shape of the graph is different. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, D = 90, TM = 6, SC = 12 / D, X0 = -6, CS = .4;
  const MO = { up: { n: 'Speeding up', u: 0, a: 5 }, eq: { n: 'Steady speed', u: 15, a: 0 }, dn: { n: 'Slowing down', u: 30, a: -5 } }, KEY = Object.keys(MO);
  LAB.tabs.push({
    nav: 'Curved graphs', title: 'When the speed changes', table: true, tableTitle: 'Distance covered in each second', hold: 3.5,
    explain: 'If the speed changes, the distance-time graph is a curve. The curve gets steeper when the car speeds up. It gets flatter when the car slows down.',
    params: [
      { key: 'm', type: 'choice', label: 'Motion of the car', def: 'up', physical: true, options: KEY.map(v => ({ v, label: MO[v].n })) },
      { key: 'c', type: 'choice', label: 'Lines of the other two motions', def: 'off', physical: false, options: [{ v: 'off', label: 'Hide' }, { v: 'on', label: 'Show' }] },
      { key: 'time', type: 'time', label: 'Clock (drag to scrub)', min: 0, max: 6, step: .02, dec: 2, unit: 's' }
    ],
    reads: [{ k: 'v', label: 'Speed now', c: 'cyan' }, { k: 'd', label: 'Distance', c: 'amber' }, { k: 't', label: 'Time' }, { k: 'l', label: 'Shape of the graph' }],
    steps: ['Press Start. The short blue line on the graph shows how steep the curve is now.', 'Look at the gold markers on the track. The car leaves one every second. Are the gaps equal?', 'Choose Slowing down. How is the curve different?', 'Show the other lines. What is the same for all three motions?'],
    remember: ['A straight line means equal distances in equal times: uniform motion.', 'A curved line means unequal distances in equal times: non-uniform motion.', 'The steepness at a point shows the speed at that moment.', 'Average speed uses only the total distance and the total time.'],
    auto: [
      { set: { m: 'up', c: 'off' }, say: 'Speeding up: the gaps grow and the curve gets steeper.' },
      { set: { m: 'eq', c: 'on' }, say: 'Steady speed: equal gaps and a straight line.' },
      { set: { m: 'dn', c: 'on' }, say: 'Slowing down: the gaps shrink and the curve gets flatter.' }
    ],
    note: 'Shown at half speed. The car is drawn 3 times larger than the distance scale.',
    build() {
      const { scene, root } = LAB.engine.stage(18), b = new K.Batch(), L = 15.8; K.base(b, L, -3.2, 2.9, -.02);
      const road = K.strip(L - .08, 3.1, 4, 512, 396, (g, w, h) => { g.fillStyle = '#4a4f55'; g.fillRect(0, 0, w, h); K.noise(g, w, h, 16000, 2, .13); g.fillStyle = 'rgba(16,18,20,.25)'; g.fillRect(0, h * .33, w, h * .08); g.fillRect(0, h * .56, w, h * .08); g.fillStyle = '#e9edf0'; g.fillRect(0, h * .03, w, h * .025); g.fillRect(0, h * .945, w, h * .025); }); road.position.set(0, .012, .72); root.add(road);
      const kb = K.strip(L - .08, .24, 1, 256, 64, (g, w, h) => { g.fillStyle = '#f2f4f6'; g.fillRect(0, 0, w, h); g.fillStyle = '#d0202e'; g.fillRect(0, 0, w / 2, h); }); kb.position.set(0, .014, -.95); root.add(kb); b.add(K.box(L - .1, .05, 2.2), M.grass(), [0, 0, -2.12]);
      for (const x of [X0, X0 + 12]) root.add(K.mesh(new T.PlaneGeometry(.24, 2.8).rotateX(-Math.PI / 2), K.once('chequer', () => new T.MeshStandardMaterial({ roughness: .8, map: K.canvasTex(32, 376, (g) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 24; j++) { g.fillStyle = (i + j) % 2 ? '#fff' : '#15191c'; g.fillRect(i * 16, j * 16, 16, 16); } }) })), [x, .018, .72], null, false));
      for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) b.add(new T.TorusGeometry(.1, .05, 10, 18), k % 2 ? M.satin(0xd0202e) : M.satin(0xf2f4f6), [s * (6.75 + i * .21), .07 + k * .1, -1.2], [Math.PI / 2, 0, 0]); } b.build(root); root.add(LAB.trees([[-7.25, 0, -2.3, .55], [7.25, 0, -2.3, .58]], 9));
      const ch = LAB.chart({ W: 12.6, H: 4.5, tm: 6, ts: 1, vm: 90, vs: 15, name: 'Distance', unit: 'm', color: K.DIST, leg: .5 }); ch.g.position.set(0, .55, -1.95); root.add(ch.g); const rl = LAB.ruler(X0, X0 + 12, 90, 15); rl.position.set(0, .03, 2.72); root.add(rl);
      const car = LAB.raceCar(); car.g.scale.setScalar(CS); car.g.position.set(X0, .015, .45); root.add(car.g); const bar = K.bar(K.DIST, X0, .43, 2.36); root.add(bar);
      const pins = []; for (let i = 0; i <= TM; i++) { const p = K.mesh(K.lathe([[0, .3], [.02, .29], [.035, .22], [.1, .03], [.13, .02], [.13, 0], [0, 0]], 24), M.glow(0xffb300, .75), [0, .015, 1.42], null, false); root.add(p); pins.push(p); }
      const oth = KEY.map(k => { const l = ch.line(0x8b9bb0, .026, .6); l.draw(t => MO[k].u * t + MO[k].a * t * t / 2, TM); return l; }), ln = ch.line(K.DIST, .055), bd = ch.bead(K.DIST), sl = ch.seg(K.VEL, .038, .8), dots = []; for (let i = 0; i <= TM; i++) dots.push(ch.dot(0xffb300, .1)); sl.renderOrder = 2;
      const va = K.arrow(K.VEL, .045); root.add(va);
      const s = LAB.timed({
        scene, root, rate: () => .5, fine: .4, cam: { target: [0, 2.15, -.4], dir: [0, .36, 1], w: 16, h: 7.4, min: .28, max: 1.3, floor: .2, wNarrow: 13.8 }, tmax: TM,
        m: () => MO[s.P.m], v: (t = s.t) => s.m().u + s.m().a * t, d: (t = s.t) => s.m().u * t + s.m().a * t * t / 2,
        reset() { s.tmax = TM; s.restart(); },
        sync() {
          const d = s.d(), v = Math.max(0, s.v()); car.g.position.x = X0 + d * SC; car.pose(d / 3, s.t > 0 && !s.done ? s.m().a : 0); bar.len(d * SC); va.position.set(car.g.position.x, .74, .55); va.setLen(v * .05); ln.draw(s.d, s.t); bd.put(s.t, d); pins.forEach((p, i) => { p.visible = dots[i].visible = i <= s.t + 1e-6; p.position.x = X0 + s.d(i) * SC; dots[i].put(i, s.d(i)); }); KEY.forEach((k, i) => { oth[i].visible = s.P.c === 'on' && k !== s.P.m; });
          const kx = ch.X(1) - ch.X(0), ky = ch.Y(1) - ch.Y(0), l = Math.hypot(kx, v * ky), h = .85 / l, t0 = Math.max(0, s.t - h, v ? s.t - d / v : 0), t1 = Math.min(TM, s.t + h, v ? s.t + (D - d) / v : 9); sl.put(t0, d + v * (t0 - s.t), t1, d + v * (t1 - s.t), .05);
        },
        clock: () => 't = ' + F(s.t) + ' s',
        read() {
          const k = s.P.m, v = Math.max(0, s.v()), rw = []; for (let i = 1; i <= TM; i++) rw.push(i <= s.t + 1e-6 ? [`${i - 1} to ${i} s`, F(s.d(i) - s.d(i - 1)) + ' m', F(s.d(i)) + ' m'] : [`${i - 1} to ${i} s`, '…', '…']);
          return { r: { v: F(v) + ' m/s', d: F(s.d()) + ' m', t: F(s.t, 2) + ' s', l: { up: 'gets steeper', eq: 'straight line', dn: 'gets flatter' }[k] },
            verdict: s.done ? ['info', '90 m ÷ 6 s = 15 m/s average', 'All three motions have this same average speed. Only the shape of the graph shows how the speed changed.'] : [k === 'eq' ? 'rest' : 'info', k === 'eq' ? 'Uniform motion' : 'Non-uniform motion', { up: 'In each second the car covers more distance than in the second before.', eq: 'The car covers 15 m in every second.', dn: 'In each second the car covers less distance than in the second before.' }[k]], table: { head: ['Interval', { t: 'Covered', c: 'amber' }, 'Total'], rows: rw } };
        }
      });
      s.labels = [{ cls: 'cyan', text: () => F(Math.max(0, s.v())) + ' m/s', at: v => v.set(car.g.position.x + .3, .8, .55), lift: 6, pr: 3 }, { cls: 'amber', text: () => F(s.t) + ' s, ' + F(s.d(), 0) + ' m', at: v => ch.at(v, s.t, s.d(), .1), lift: 16, pr: 4 }].concat(KEY.map((k, i) => ({ text: () => s.P.c === 'on' && k !== s.P.m ? MO[k].n : '', at: v => ch.at(v, [3.3, 2.2, 1.35][i], MO[k].u * [3.3, 2.2, 1.35][i] + MO[k].a * [3.3, 2.2, 1.35][i] ** 2 / 2), lift: 4, pr: 1 })));
      return s;
    }
  });
})();

/* ===== tabs/4-velocity-time ===== */
/* Tab 4: a glass lift speeds up, travels steadily and slows down. Two graphs show the same trip. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, TM = 12, SC = .15;
  LAB.tabs.push({
    nav: 'Velocity-time', title: 'Velocity-time graph', table: true, tableTitle: 'Same shape, different meaning', hold: 3.5,
    explain: 'A velocity-time graph shows the velocity at each moment. Its slope is the acceleration. Here the lift goes up, and up is the positive direction.',
    params: [
      { key: 'v', type: 'range', label: 'Highest velocity', min: 1, max: 3, step: .5, dec: 1, unit: 'm/s', def: 3, physical: true },
      { key: 'a', type: 'range', label: 'Time to speed up', min: 1, max: 5, step: 1, dec: 0, unit: 's', def: 3, physical: true },
      { key: 'b', type: 'range', label: 'Time to slow down', min: 1, max: 5, step: 1, dec: 0, unit: 's', def: 2, physical: true },
      { key: 'time', type: 'time', label: 'Clock (drag to scrub)', min: 0, max: 12, step: .05, dec: 1, unit: 's' }
    ],
    reads: [{ k: 'v', label: 'Velocity now', c: 'cyan' }, { k: 'a', label: 'Acceleration (slope)', c: 'amber' }, { k: 'd', label: 'Distance' }, { k: 's', label: 'Lift is' }],
    steps: ['Press Start. Follow the lift and both graphs.', 'The blue line becomes flat. Is the lift at rest? Look at the red graph.', 'Make the time to speed up shorter. What happens to the slope?', 'Drag the clock to the last part. What sign does the acceleration have?'],
    remember: ['Slope of a velocity-time graph = acceleration, in m/s².', 'Flat line above zero: constant velocity, zero acceleration.', 'Line falling towards zero: the object is slowing down.', 'Always read the vertical axis first. A flat line means different things on the two graphs.'],
    auto: [
      { set: { v: 3, a: 3, b: 2 }, say: 'Speeding up, steady velocity, slowing down.' },
      { set: { v: 3, a: 1, b: 5 }, say: 'Quick start, gentle stop: a steep line first, a shallow line last.' },
      { set: { v: 1.5, a: 5, b: 1 }, say: 'A lower velocity and a gentle start: a smaller slope.' }
    ],
    note: 'The acceleration is steady in each part. The cabin is drawn larger than the height scale.',
    build() {
      const { scene, root } = LAB.engine.stage(18), b = new K.Batch(), H = 33 * SC; K.base(b, 16.4, -2.5, 2.3, 0); b.add(K.rbox(16.1, .06, 4.5, .02), M.concrete(0xd3d8db), [0, 0, -.1]).add(K.rbox(3, .05, 1.6, .02), M.satin(0x7a1f2b), [0, .025, 1.2]);
      for (const s of [-1, 1]) for (const z of [.75, 1.75]) b.add(K.lathe([[0, 0], [.14, 0], [.12, .03], [.025, .05], [.022, .5], [.045, .53], [0, .57]], 20), M.metal(0xc9a24a, .25), [s * 1.35, .04, z]); for (const s of [-1, 1]) b.add(K.tube([[s * 1.35, .52, .75], [s * 1.35, .38, 1.25], [s * 1.35, .52, 1.75]], .022, 20, 8), M.cloth(0x7a1f2b)); b.build(root);
      for (const s of [-1, 1]) { const pt = new T.Group(), pb = new K.Batch(); pb.add(K.lathe([[0, 0], [.17, 0], [.24, .34], [.21, .34], [.19, .3], [0, .3]], 28), M.satin(0xf2f4f6)).build(pt); const t = LAB.trees([[0, .22, 0, .24]], 5); pt.add(t); pt.position.set(s * 1.9, .03, 1.55); root.add(pt); }
      const lf = LAB.lift(H, .95, .3); lf.g.position.z = -.35; root.add(lf.g);
      const mk = (o, s) => { const c = LAB.chart(Object.assign({ W: 6.1, H: 5.2, tm: TM, ts: 2, l: 1.3, fs: .37, leg: .85 }, o)); c.g.position.set(s * 4.5, .92, -.75); root.add(c.g); return c; };
      const cv = mk({ vm: 4, vs: 1, name: 'Velocity', unit: 'm/s', color: K.VEL }, -1), cd = mk({ vm: 35, vs: 5, name: 'Distance', unit: 'm', color: K.DIST }, 1), tri = cv.tri(), lv = cv.line(K.VEL, .055), ld = cd.line(K.DIST, .055), bv = cv.bead(K.VEL), bd = cd.bead(K.DIST);
      const va = K.arrow(K.VEL, .05), vg = new T.Group(); vg.add(va); vg.rotation.z = Math.PI / 2; vg.position.set(-.98, 0, .1); root.add(vg);
      const s = LAB.timed({
        scene, root, cam: { target: [0, 3.55, -.3], dir: [0, .2, 1], w: 16.2, h: 8.4, min: .26, max: 1.3, floor: .3, wNarrow: 15 }, tmax: TM,
        ph: (t = s.t) => t < s.P.a - 1e-6 ? 0 : t < TM - s.P.b - 1e-6 ? 1 : 2, slope: i => [s.P.v / s.P.a, 0, -s.P.v / s.P.b][i], end: () => [s.P.a, TM - s.P.b, TM], from: () => [0, s.P.a, TM - s.P.b],
        v: (t = s.t) => { const { v, a, b } = s.P; return t < a ? v * t / a : t < TM - b ? v : Math.max(0, v * (TM - t) / b); }, d: (t = s.t) => { const { v, a, b } = s.P, q = Math.max(0, t - TM + b); return t < a ? v * t * t / a / 2 : v * a / 2 + v * (Math.min(t, TM - b) - a) + v * q - v * q * q / b / 2; },
        reset() { s.tmax = TM; s.restart(); },
        sync() { const v = s.v(), d = s.d(), kn = [s.P.a, TM - s.P.b], p = s.ph(), f = s.from()[p]; lf.set(d * SC); lv.draw(s.v, s.t, kn); ld.draw(s.d, s.t, kn); bv.put(s.t, v); bd.put(s.t, d); if (p !== 1 && s.t - f > .4) tri.put(f, s.v(f), s.t, v); else tri.hide(); vg.position.y = .55 + d * SC; va.setLen(v * .42); },
        clock: () => 't = ' + F(s.t) + ' s',
        read() {
          const p = s.ph(), { v, a, b } = s.P, on = s.t > 0 && !s.done, k = !on ? -1 : p, row = (i, x, y, z) => [(k === i ? '● ' : '') + x, y, z], A = s.slope(p);
          return { r: { v: F(s.v(), 2) + ' m/s', a: on ? (A ? LAB.sg(A, 2) : '0') + ' m/s²' : '0 m/s²', d: F(s.d()) + ' m', s: on ? ['speeding up', 'at constant velocity', 'slowing down'][p] : 'at rest' },
            verdict: !s.t ? ['info', 'Ready', 'The lift is at rest at the ground stop.'] : s.done ? ['info', `${F(s.d())} m in ${TM} s`, 'The velocity is zero again, so the lift is at rest. The distance stays at its last value.'] : p === 1 ? ['rest', 'Slope = 0: constant velocity', `The blue line is flat, but the lift still rises ${F(v)} m in every second.`] : p ? ['info', `(0 − ${F(v)}) ÷ ${b} = ${F(A, 2)} m/s²`, 'The blue line falls, so the acceleration is negative. The lift still goes up, but more and more slowly.'] : ['info', `(${F(v)} − 0) ÷ ${a} = ${F(A, 2)} m/s²`, 'The blue line rises, so the velocity grows by the same amount in every second.'],
            table: { head: ['Line', { t: 'Distance-time', c: 'amber' }, { t: 'Velocity-time', c: 'cyan' }], rows: [row(0, 'Straight, rising', 'constant speed', 'steady acceleration'), row(1, 'Flat', 'at rest', 'constant velocity (at rest if the line is at zero)'), row(2, 'Straight, falling towards zero', 'not possible: distance covered never gets smaller', 'steady slowing down')] } };
        }
      });
      s.labels = [{ cls: 'cyan', text: () => F(s.v()) + ' m/s', at: v => cv.at(v, s.t, s.v(), .1), lift: 16, pr: 4 }, { cls: 'amber', text: () => F(s.d()) + ' m', at: v => cd.at(v, s.t, s.d(), .1), lift: 16, pr: 4 }];
      return s;
    }
  });
})();

/* ===== tabs/5-area ===== */
/* Tab 5: a Moon buggy. The area under its velocity-time graph equals its displacement. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, SC = 1 / 3, X0 = -6, BS = .5, Z = 1.0, GOLD = 0xe89a00;
  LAB.tabs.push({
    nav: 'Area', title: 'Area shows displacement', table: true, tableTitle: 'Area under the line', hold: 4,
    explain: 'The area between a velocity-time graph and the time axis is the displacement. Each grid square is 1 m/s high and 1 s wide, so it stands for 1 m.',
    params: [
      { key: 'u', type: 'range', label: 'Initial velocity, u', min: 0, max: 6, step: 1, dec: 0, unit: 'm/s', def: 2, physical: true },
      { key: 'v', type: 'range', label: 'Final velocity, v', min: 0, max: 6, step: 1, dec: 0, unit: 'm/s', def: 6, physical: true },
      { key: 'T', type: 'range', label: 'Time taken, t', min: 2, max: 6, step: 1, dec: 0, unit: 's', def: 5, physical: true },
      { key: 'time', type: 'time', label: 'Clock (drag to scrub)', min: 0, max: 6, step: .02, dec: 2, unit: 's' }
    ],
    reads: [{ k: 'v', label: 'Velocity now', c: 'cyan' }, { k: 't', label: 'Time' }, { k: 'q', label: 'Area under the line', c: 'cyan' }, { k: 'd', label: 'Displacement on the ground' }],
    steps: ['Press Start. The shaded area and the bar on the ground grow together.', 'At the end, find the area of the rectangle and of the triangle. Add them.', 'Set u and v to the same value. Which shape is left?', 'Swap u and v. Is the displacement the same?'],
    remember: ['Area under a velocity-time graph = displacement.', 'Constant velocity: the area is a rectangle, velocity × time.', 'Steady acceleration from rest: the area is a triangle, ½ × time × final velocity.', 'm/s × s = m, so this area is a length.'],
    auto: [
      { set: { u: 2, v: 6, T: 5 }, say: 'A rectangle of 10 m and a triangle of 10 m: 20 m in total.' },
      { set: { u: 4, v: 4, T: 6 }, say: 'Constant velocity: only a rectangle, 4 × 6 = 24 m.' },
      { set: { u: 6, v: 0, T: 4 }, say: 'Slowing to rest: only a triangle, ½ × 4 × 6 = 12 m.' }
    ],
    note: 'Shown at half speed. The buggy is drawn 1.5 times larger than the distance scale. The lander is not to scale.',
    build() {
      const { scene, root } = LAB.engine.stage(18), b = new K.Batch(), L = 16.8; K.base(b, L, -3.4, 2.9, -.24); b.add(K.rbox(L - .02, .4, 6.24, .02), M.satin(0x6d6c6a), [0, -.36, -.25]); b.build(root); root.add(LAB.lunar(L - .1, -3.35, 2.85, Z));
      const r = K.rng(3), rk = []; for (let i = 0; i < 26; i++) { const x = (r() - .5) * 15.6, z = r() < .6 ? -.9 + r() * .9 : -3 + r() * 1.2; rk.push([x, z, .04 + r() * r() * .16]); } const rg = new T.IcosahedronGeometry(1, 2), rp = rg.attributes.position; for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), k = 1 + .16 * Math.sin(x * 4 + y * 3) + .12 * Math.sin(z * 5 - x * 2); rp.setXYZ(i, x * k, y * k * .75, z * k); } rg.computeVertexNormals(); const ro = new T.InstancedMesh(rg, M.concrete(0x8a8986), rk.length), mx = new T.Matrix4(); rk.forEach(([x, z, q], i) => ro.setMatrixAt(i, mx.compose(new T.Vector3(x, q * .2, z), new T.Quaternion().setFromEuler(new T.Euler(0, i, 0)), new T.Vector3(q, q, q)))); ro.castShadow = ro.receiveShadow = true; root.add(ro);
      const ld = LAB.lander(); ld.scale.setScalar(.34); ld.position.set(6.85, .02, -1.75); ld.rotation.y = -2.2; root.add(ld);
      const ch = LAB.chart({ W: 11.6, H: 4.5, tm: 6, ts: 1, vm: 6, vs: 1, name: 'Velocity', unit: 'm/s', color: K.VEL, leg: .5, minor: [1, 1] }); ch.g.position.set(-.9, .55, -2.1); root.add(ch.g); const rl = LAB.ruler(X0, X0 + 12, 36, 6); rl.position.set(0, .03, 2.72); root.add(rl);
      const by = LAB.moonBuggy(); by.g.scale.setScalar(BS); by.g.position.set(X0, 0, Z); root.add(by.g); const b1 = K.bar(K.VEL, X0, .44, 2.36, .08, .16), b2 = K.bar(GOLD, X0, .44, 2.36, .08, .16); root.add(b1, b2);
      const f1 = ch.fill(K.VEL, .42, -.03), f2 = ch.fill(GOLD, .6, -.02), ln = ch.line(K.VEL, .055), bd = ch.bead(K.VEL), sp = ch.seg(0x8a5a00, .02, .5), sq = [0, 1, 2, 3].map(() => ch.seg(0x002147, .024, .4)); [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]].forEach((q, i) => sq[i].put(...q, .02));
      const s = LAB.timed({
        scene, root, rate: () => .5, fine: .4, cam: { target: [0, 2.1, -.4], dir: [0, .36, 1], w: 16.9, h: 7.5, min: .28, max: 1.3, floor: .2, wNarrow: 14.6 }, tmax: 5,
        a: () => (s.P.v - s.P.u) / s.P.T, v: (t = s.t) => s.P.u + s.a() * t, d: (t = s.t) => s.P.u * t + s.a() * t * t / 2, lo: () => Math.min(s.P.u, s.P.v), rect: () => s.lo() * s.P.T, tri: () => Math.abs(s.P.v - s.P.u) * s.P.T / 2,
        reset() { s.tmax = s.P.T; s.restart(); },
        sync() {
          const d = s.d(), T0 = s.t, e = s.done; by.g.position.x = X0 + d * SC; by.roll(d * SC / BS); by.up.rotation.z = s.t && !e ? s.a() * .008 : 0; ln.draw(s.v, T0); bd.put(T0, s.v());
          if (e) { f1.draw(() => s.lo(), () => 0, 0, T0); f2.draw(s.v, () => s.lo(), 0, T0); f1.visible = s.rect() > 0; f2.visible = s.tri() > 0; b1.len(s.rect() * SC); b2.len(s.tri() * SC, X0 + s.rect() * SC); } else { f1.draw(s.v, () => 0, 0, T0); f2.visible = false; b1.len(d * SC); b2.visible = false; } if (e && s.rect() && s.tri()) sp.put(0, s.lo(), T0, s.lo(), .03); else sp.visible = false;
        },
        clock: () => 't = ' + F(s.t) + ' s',
        read() {
          const { u, v, T: TT } = s.P, e = s.done, q = s.rect(), w = s.tri(), hi = Math.abs(v - u);
          return { r: { v: F(s.v()) + ' m/s', t: F(s.t, 2) + ' s', q: F(s.d()) + ' m', d: F(s.d()) + ' m' },
            verdict: !u && !v ? ['rest', 'At rest: area = 0', 'The line lies on the time axis, so the displacement is zero.'] : !e ? ['info', `Area so far: ${F(s.d())} m`, `The number of shaded grid squares equals the metres covered.`] : q && w ? ['info', `${F(q, 0)} m + ${F(w)} m = ${F(q + w)} m`, 'Rectangle plus triangle. On the ground, the blue and gold bars together reach the buggy.'] : q ? ['info', `${u} m/s × ${TT} s = ${F(q, 0)} m`, 'The velocity is constant, so the area is a rectangle.'] : ['info', `½ × ${TT} s × ${hi} m/s = ${F(w)} m`, 'The area is a triangle.'],
            table: { head: ['Shape', 'Calculation', { t: 'Area', c: 'cyan' }], rows: e ? [['Rectangle', `${s.lo()} × ${TT}`, F(q) + ' m'], ['Triangle', `½ × ${TT} × ${hi}`, F(w) + ' m'], ['Total', '', F(q + w) + ' m']] : [['Rectangle', '…', '…'], ['Triangle', '…', '…'], ['Total', '…', '…']] } };
        }
      });
      s.labels = [{ cls: 'cyan', text: () => F(s.v()) + ' m/s', at: v => ch.at(v, s.t, s.v(), .1), lift: 16, pr: 4 }, { text: () => F(s.d()) + ' m', at: v => v.set(by.g.position.x, 1.18, Z), lift: 6, pr: 3 }, { text: () => s.done && s.rect() ? 'Rectangle ' + F(s.rect(), 0) + ' m' : '', at: v => ch.at(v, s.P.T * .6, s.lo() / 2), lift: -12, pr: 5 }, { text: () => s.done && s.tri() ? 'Triangle ' + F(s.tri()) + ' m' : '', at: v => ch.at(v, s.P.T * (s.P.v > s.P.u ? .7 : .3), s.lo() + (Math.max(s.P.u, s.P.v) - s.lo()) * .33), lift: -12, pr: 5 }, { text: () => !s.done && s.t < 1.2 ? '1 square = 1 m' : '', at: v => ch.at(v, .5, .5), lift: -12, pr: 2 }];
      return s;
    }
  });
})();

/* ===== tabs/6-challenge ===== */
/* Tab 6: fly the drone so that its graph matches the target, or use the area to place the flag. Judged from the flight. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, F = LAB.fmt, SC = .25, X0 = -6, TM = 12, Z = 1.25, GREEN = 0x2e9e5b;
  /* sp: speeds in the three 4 s stages. kn: [time, velocity] corners of a velocity-time graph. */
  const MIS = {
    1: { n: 'Fly, hover, fly', sp: [2, 0, 4], q: 'Set the three speeds so that your red line covers the green line.' },
    2: { n: 'Three slopes', sp: [4, 1, 3], q: 'Every stage has a different slope. Match all three.' },
    3: { n: 'Late start', sp: [0, 3, 1], q: 'Read the flat part first. Then match the slopes.' },
    4: { n: 'Slow to a stop', kn: [[0, 4], [4, 4], [12, 0]], q: 'The blue graph is the flight plan. Use the area to find the stopping point, and place the flag there.' },
    5: { n: 'Full trip', kn: [[0, 0], [4, 4], [6, 4], [12, 0]], q: 'Find the total area under this graph. Place the flag where the drone will stop.' }
  };
  const got = new Set(), dt = s => !!MIS[s.P.m].sp, row = (k, l) => ({ key: k, type: 'range', label: l, min: 0, max: 4, step: 1, dec: 0, unit: 'm/s', def: 1, physical: true, show: dt });
  LAB.tabs.push({
    nav: 'Challenge', title: 'Match the graph', startLabel: 'Fly', pips: 5, hold: 3,
    explain: 'Missions 1 to 3: choose the speeds that give the green distance-time graph. Missions 4 and 5: use the velocity-time graph to find how far the drone flies.',
    params: [
      { key: 'm', type: 'choice', label: 'Mission', def: 1, physical: true, options: [1, 2, 3, 4, 5].map(v => ({ v, label: String(v) })) },
      row('a', 'Speed from 0 s to 4 s'), row('b', 'Speed from 4 s to 8 s'), row('c', 'Speed from 8 s to 12 s'),
      { key: 'f', type: 'range', label: 'Position of the flag', min: 0, max: 48, step: 1, dec: 0, unit: 'm', def: 10, physical: true, show: s => !dt(s) },
      { key: 'go', type: 'pad', label: 'Continue', options: [{ v: 'next', label: 'Next mission' }] }
    ],
    reads: [{ k: 't', label: 'Clock' }, { k: 'd', label: 'Distance', c: 'amber' }, { k: 'v', label: 'Velocity now', c: 'cyan' }, { k: 'g', label: 'Graph type' }],
    steps: ['Read the vertical axis. Which type of graph is it?', 'On a distance-time graph, find the slope of each part.', 'On a velocity-time graph, find the area of each part.', 'Set your answer and press Fly. If you miss, compare and try again.'],
    remember: ['Distance-time graph: the slope is the speed.', 'Velocity-time graph: the slope is the acceleration, and the area is the displacement.', 'Read the axis labels before you read the line.'],
    auto: [
      { set: { m: 1, a: 2, b: 0, c: 4, f: 0 }, say: 'Mission 1: slopes 8 ÷ 4, 0 ÷ 4 and 16 ÷ 4 give 2, 0 and 4 m/s.' }, { set: { m: 2, a: 4, b: 2, c: 3, f: 0 }, say: 'A miss: the middle part needs 4 ÷ 4 = 1 m/s, not 2 m/s.' }, { set: { m: 3, a: 0, b: 3, c: 1, f: 0 }, say: 'Mission 3: a flat line first, so the drone waits.' }, { set: { m: 4, f: 32, a: 1, b: 1, c: 1 }, say: 'Mission 4: 4 × 4 + ½ × 8 × 4 = 32 m.' }, { set: { m: 5, f: 28, a: 1, b: 1, c: 1 }, say: 'Mission 5: 8 + 8 + 12 = 28 m.' }
    ],
    note: 'In missions 1 to 3 the speed changes in an instant. The drone is drawn larger than the distance scale.',
    build() {
      const { scene, root } = LAB.engine.stage(18), b = new K.Batch(), L = 15.8; K.base(b, L, -3.2, 2.9, -.02); b.add(K.box(L - .1, .05, 5.95), M.grass(), [0, 0, -.15]).add(K.rbox(13.4, .03, 1.5, .012), M.concrete(0xc3c8cb), [0, .025, Z]); for (let m = 0; m <= 48; m += 6) b.add(K.box(.035, .006, 1.3), M.satin(0xffffff), [X0 + m * SC, .043, Z]); LAB.pad(b, X0, .03, Z, 0xffc20e); b.build(root);
      const hs = new T.Group(), hb = new K.Batch(); LAB.house(hb, 0, 0, 0); hb.build(hs); hs.scale.setScalar(.2); hs.position.set(7.2, .02, -2.1); root.add(hs); const h2 = hs.clone(); h2.position.x = -7.2; root.add(h2, LAB.trees([[-7.3, .02, -1.0, .32], [7.3, .02, -1.0, .34], [-7.35, .02, .1, .25], [7.35, .02, .1, .27]], 9));
      const mk = o => { const c = LAB.chart(Object.assign({ W: 12.6, H: 4.5, tm: TM, ts: 2, leg: .5 }, o)); c.g.position.set(0, .55, -1.95); root.add(c.g); return c; }, cd = mk({ vm: 48, vs: 8, name: 'Distance', unit: 'm', color: K.DIST }), cv = mk({ vm: 5, vs: 1, name: 'Velocity', unit: 'm/s', color: K.VEL, minor: [1, 1] }), rl = LAB.ruler(X0, X0 + 12, 48, 8); rl.position.set(0, .03, 2.72); root.add(rl);
      const tg = cd.line(GREEN, .085, .7), ln = cd.line(K.DIST, .05), bd = cd.bead(K.DIST), pl = cv.line(K.VEL, .055), bv = cv.bead(K.VEL), ar = cv.fill(K.VEL, .4, -.03); tg.position.z = -.05;
      const dr = LAB.drone(); dr.g.scale.setScalar(1.15); root.add(dr.g); const bar = K.bar(K.DIST, X0, .43, 2.36); root.add(bar);
      const fg = new T.Group(), fb = new K.Batch(); LAB.pad(fb, 0, 0, 0, GREEN); fb.add(K.cyl(.022, .028, 1.5, 14), M.metal(0xd3d9de, .25), [0, .75, -.72]).add(new T.SphereGeometry(.045, 14, 10), M.metal(0xc9a24a, .25), [0, 1.52, -.72]).add(K.extrude([[0, 0], [.62, .2], [0, .42]], .025, .008), M.paint(GREEN), [.02, 1.06, -.72]).build(fg); fg.position.set(X0, .03, Z); root.add(fg);
      const s = LAB.timed({
        scene, root, res: null, passed: () => got, rate: () => 1.5, cam: { target: [0, 2.15, -.4], dir: [0, .36, 1], w: 16, h: 7.4, min: .28, max: 1.3, floor: .2, wNarrow: 13.8 }, tmax: TM, mis: () => MIS[s.P.m], my: () => [s.P.a, s.P.b, s.P.c],
        sd: (sp, t) => sp.reduce((q, v, i) => q + v * K.clamp(t - 4 * i, 0, 4), 0), pv: t => { const k = s.mis().kn; let i = 1; while (i < k.length - 1 && t > k[i][0]) i++; const [a, u] = k[i - 1], [c, v] = k[i]; return u + (v - u) * (t - a) / (c - a); }, pd: t => { const k = s.mis().kn; let q = 0; for (let i = 1; i < k.length; i++) { const e = Math.min(t, k[i][0]); if (e > k[i - 1][0]) q += (s.pv(e) + s.pv(k[i - 1][0])) / 2 * (e - k[i - 1][0]); } return q; },
        d: (t = s.t) => dt(s) ? s.sd(s.my(), t) : s.pd(t), v: (t = s.t) => dt(s) ? s.done ? 0 : s.my()[Math.min(2, Math.floor(t / 4 + 1e-6))] : s.pv(t),
        reset() { s.res = null; s.tmax = TM; s.restart(); const q = dt(s); cd.g.visible = q; cv.g.visible = fg.visible = !q; if (q) tg.draw(t => s.sd(s.mis().sp, t), TM, [4, 8]); else pl.draw(s.pv, TM, s.mis().kn.map(k => k[0])); fg.position.x = X0 + s.P.f * SC; },
        manual() { Object.assign(s.P, { a: 1, b: 1, c: 1, f: 10 }); s.reset(); }, // do not hand over the demonstrated answer
        action() { s.P.m = s.P.m % 5 + 1; Object.assign(s.P, { a: 1, b: 1, c: 1, f: 10 }); s.reset(); return 'stop'; },
        sync() {
          const d = s.d(), v = s.v(), on = s.t > 0, a = !dt(s) && !s.done && on ? (s.pv(Math.min(TM, s.t + .05)) - s.pv(Math.max(0, s.t - .05))) / .1 : 0, land = !dt(s) && s.done ? .53 : .95; dr.g.position.set(X0 + d * SC, land + (s.done ? 0 : Math.sin(s.t * 2.3) * .025), Z); dr.g.rotation.z = on && !s.done ? -(v * .035 + a * .09) : 0; dr.spin(s.t); bar.len(d * SC);
          if (dt(s)) { ln.draw(s.d, s.t, [4, 8]); bd.put(s.t, d); } else { ar.draw(s.pv, () => 0, 0, s.t); bv.put(s.t, v); }
        },
        clock: () => 'clock ' + F(s.t) + ' s',
        read() {
          const m = s.mis(), q = dt(s), D = s.d(TM); let vd = ['info', `Mission ${s.P.m}: ${m.n}`, m.q];
          if (s.res) vd = ['rest', `Mission ${s.P.m} complete`, q ? `The slopes are ${m.sp.join(', ')} m/s. The two lines match.` : `The total area is ${F(D, 0)} m, and the drone landed at the flag.`];
          else if (s.res === false) { const i = q ? m.sp.findIndex((v, k) => v !== s.my()[k]) : 0; vd = ['info', 'Not yet', q ? `Look at ${4 * i} s to ${4 * i + 4} s. The green line rises ${m.sp[i] * 4} m in 4 s. Your line rises ${s.my()[i] * 4} m.` : `The flag is at ${s.P.f} m, but the drone landed ${Math.abs(D - s.P.f)} m ${D > s.P.f ? 'beyond' : 'before'} it. Split the area into simple shapes and add them.`]; }
          return { r: { t: F(s.t) + ' s', d: F(s.d()) + ' m', v: F(s.v()) + ' m/s', g: q ? 'distance-time' : 'velocity-time' }, verdict: vd };
        }
      }, () => { s.res = null; if (s.done) { s.res = dt(s) ? s.mis().sp.every((v, i) => v === s.my()[i]) : Math.abs(s.pd(TM) - s.P.f) < .01; if (s.res && LAB.app.mode === 'manual') got.add(s.P.m); } });
      s.labels = [{ cls: 'amber', text: () => dt(s) && s.t ? 'You ' + F(s.d(), 0) + ' m' : '', at: v => cd.at(v, s.t, s.d(), .1), lift: 16, pr: 4 }, { text: () => dt(s) ? 'Target' : '', at: v => cd.at(v, 10.6, s.sd(s.mis().sp, 10.6)), lift: 10, pr: 2 }, { cls: 'cyan', text: () => dt(s) ? '' : F(s.v()) + ' m/s', at: v => cv.at(v, s.t, s.v(), .1), lift: 16, pr: 4 }, { text: () => dt(s) ? '' : 'Flag ' + s.P.f + ' m', at: v => v.set(fg.position.x, 1.56, Z - .72), lift: 4, pr: 3 }];
      return s;
    }
  });
})();

/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['draw', 'slope', 'curves', 'velocity', 'area', 'challenge'];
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
