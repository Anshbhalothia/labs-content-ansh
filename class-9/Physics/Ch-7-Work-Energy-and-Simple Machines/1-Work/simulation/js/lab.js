/* Work lab. Needs three.js r128 (three.min.js). Includes three.js r128 example add-ons (MIT). */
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
/* Number formatting, canvas textures, and the reader for the modelled and light-baked assets in /assets. */
(function () {
  const LAB = window.LAB = window.LAB || {}, T = THREE, K = LAB.kit = {}, AS = window.LAB_ASSETS;
  LAB.tabs = [];
  const rawHex = T.Color.prototype.setHex; T.Color.prototype.setHex = function (h) { return rawHex.call(this, h).convertSRGBToLinear(); }; // colours are given in sRGB, light is computed in linear
  const clamp = K.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  K.lerp = (a, b, t) => a + (b - a) * t; K.smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const memo = {}; K.once = (key, make) => memo[key] || (memo[key] = make());
  const minus = s => String(s).replace(/-/g, '−');
  LAB.fmt = (v, d = 1) => { const s = v.toFixed(d); return minus(+s === 0 ? s.replace('-', '') : s); };
  const F = LAB.fmt, zero = (v, d) => +v.toFixed(d) === 0;
  LAB.lr = (v, d = 0, u = 'N') => zero(v, d) ? '0 ' + u : F(Math.abs(v), d) + ' ' + u + ' ' + (v > 0 ? '→' : '←');
  K.canvasTex = (w, h, draw, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (!o.data) t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
  K.mesh = (g, m, pos, rot, shadow = true) => { const o = new T.Mesh(g, m); if (pos) o.position.set(...pos); if (rot) o.rotation.set(...rot); o.castShadow = shadow; o.receiveShadow = true; return o; };

  /* ---------- assets ---------- */
  const img = {}, TX = {};
  K.loadImages = list => Promise.all(Object.entries(list).map(([k, u]) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { img[k] = i; ok(); }; i.onerror = () => no(new Error('image ' + k)); i.src = u; })));
  K.tex = (k, srgb, rep) => { const id = k + (srgb ? 's' : '') + (rep || ''); if (TX[id]) return TX[id]; const t = new T.Texture(img[k]); t.encoding = srgb ? T.sRGBEncoding : T.LinearEncoding; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / rep, 1 / rep); } t.needsUpdate = true; return TX[id] = t; };
  const bytes = s => { const b = atob(s), n = b.length, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  const geoOf = d => {
    if (d._g) return d._g; const p = new Uint16Array(bytes(d.p)), n = p.length / 3, P = new Float32Array(n * 3), u = new Uint16Array(bytes(d.u)), U = new Float32Array(n * 2), l = new Uint16Array(bytes(d.l)), nr = new Int8Array(bytes(d.n)), N = new Int8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[3 * i + k] = d.lo[k] + p[3 * i + k] / 65535 * d.sp[k]; N[4 * i + k] = nr[3 * i + k]; } for (let k = 0; k < 2; k++) U[2 * i + k] = d.ul[k] + u[2 * i + k] / 65535 * d.us[k]; }
    const g = new T.BufferGeometry(), Q = new T.InterleavedBuffer(N, 4); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.InterleavedBufferAttribute(Q, 3, 0, true)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); const L = new Float32Array(l.length); for (let i = 0; i < l.length; i++) L[i] = l[i] / 65535; g.setAttribute('uv2', new T.BufferAttribute(L, 2));
    g.setIndex(new T.BufferAttribute(d.n4 ? new Uint32Array(bytes(d.i)) : new Uint16Array(bytes(d.i)), 1)); g.computeBoundingSphere(); d.p = d.n = d.u = d.l = d.i = null; return d._g = g;
  };
  const CARMAT = { // vehicle finishes: metallic paint, trim, glass, tyres
    paint1: { color: 0x7f8c96, metalness: .85, roughness: .33, clearcoat: 1, clearcoatRoughness: .035, phys: 1 }, paint2: { color: 0x16191c, metalness: .5, roughness: .32, clearcoat: 1, clearcoatRoughness: .05, phys: 1 }, carblack: { color: 0x101113, roughness: .7 }, carmech: { color: 0x2a2c2e, roughness: .6, metalness: .3 },
    carint: { color: 0x1b1c1e, roughness: .62 }, carleather: { color: 0x5b4636, roughness: .5 }, cardash: { color: 0x050607, roughness: .2, emissive: 0x2a6f8a, emissiveIntensity: .25 }, disc: { color: 0x8c8f92, roughness: .35, metalness: 1 }, caliper: { color: 0x7d1f1a, roughness: .35, metalness: .4 }, rimdark: { color: 0x17191b, roughness: .4, metalness: .6 }, rim: { color: 0xa9adb1, roughness: .2, metalness: 1 }, tire: { color: 0x1a1b1c, roughness: .82 },
    headlight: { color: 0x111111, roughness: .1, emissive: 0xe9f3ff, emissiveIntensity: 3.2 }, brakelight: { color: 0x3a0505, roughness: .2, emissive: 0xff1a10, emissiveIntensity: .25 }, signal: { color: 0x3a1c05, roughness: .2, emissive: 0xff7a10, emissiveIntensity: .1 }
  };
  /* Ambient light comes from the baked light map, so the environment picture only adds reflections, dimmed where the bake is dark. */
  const baked = m => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', T.ShaderChunk.lights_fragment_maps.replace(/iblIrradiance \+= [^;]*;/, '') + '\n#ifdef USE_LIGHTMAP\n' + (m.metalness > .5 ? '' : 'radiance*=clamp(dot(lightMapIrradiance,vec3(.8)),.12,1.);') + '\n#endif\n'); if (m.userData.mirror) m.userData.mirror(sh); }; m.customProgramCacheKey = () => 'bk' + (m.userData.mirror ? 'm' : '') + (m.metalness > .5 ? 'x' : ''); return m; };
  const MC = {};
  const mat = (n, set, o) => {
    const id = n + '|' + set; if (MC[id]) return MC[id]; let m;
    if (CARMAT[n]) { const c = Object.assign({}, CARMAT[n]), ph = c.phys; delete c.phys; m = new T[ph ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial'](c); m.aoMap = K.once('ramp', () => { const a = new Uint8Array(256 * 4); for (let i = 0; i < 256; i++) a[4 * i] = a[4 * i + 1] = a[4 * i + 2] = a[4 * i + 3] = i; const t = new T.DataTexture(a, 256, 1, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; }); return MC[id] = m; }
    if (n === 'tireside') return MC[id] = new T.MeshStandardMaterial({ map: K.tex('tire', true), color: 0x9a9a9a, roughness: .7 });
    if (n === 'carglass') return MC[id] = new T.MeshPhysicalMaterial({ color: 0x0a0f12, roughness: .03, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .55, depthWrite: false, side: T.DoubleSide });
    const [c, r, me, x] = AS.equip.mats[n], q = x.tex && AS.equip.tex[x.tex];
    if (n === 'scope') { const t = K.once('scopetx', () => K.canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#071014'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,170,185,.28)'; g.lineWidth = 1.5; for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(i * w / 10, 26); g.lineTo(i * w / 10, h - 26); g.stroke(); } for (let i = 0; i <= 8; i++) { const y = 26 + i * (h - 52) / 8; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } [['#d9b53c', .33, 26, 2.2], ['#4fb8d8', .68, 34, 3.1]].forEach(([c, y, a, f], k) => { g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); for (let x = 0; x <= w; x += 2) { const u = x / w * Math.PI * 2 * f; g.lineTo(x, h * y - a * (k ? Math.sin(u) : Math.exp(-(u % 6.28) * .55) * Math.sin(u * 5))); } g.stroke(); }); g.fillStyle = '#9fb8c2'; g.font = '600 17px system-ui,sans-serif'; g.fillText('CH1 200 mV   CH2 1.0 V   2.0 ms', 10, h - 7); g.fillText('Run', 10, 19); })); m = new T.MeshStandardMaterial({ color: 0x030405, roughness: .25, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); return MC[id] = m; }
    if (x.em) { m = new T.MeshStandardMaterial({ color: 0, roughness: .6 }); m.emissive.setRGB(...x.em); m.emissiveIntensity = Math.min(x.es, 5); m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -2; return MC[id] = m; }
    if (x.glass) m = new T.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: x.glass, depthWrite: x.glass > .6, side: T.DoubleSide });
    else m = new T.MeshStandardMaterial({ color: c, roughness: r, metalness: me });
    if (q) { const b = K.tex('b_' + x.tex, false, q.s); m.roughnessMap = b; m.roughness = Math.min(1, r * 1.7); if (set === 'track') m.color.multiplyScalar(.62); m.bumpMap = b; m.bumpScale = { grain: .00006, brushed: .000012, floor: .0004, concrete: .0012, asphalt: .003, plaster: .0008, mottle: .0001, epoxy: .00001, oak: .0003, mesh: .0003 }[x.tex]; if (q.m) { m.map = K.tex('m_' + x.tex, true, q.s); if (q.abs) m.color.setRGB(.8, .8, .8); else m.color.multiplyScalar(1.38); } }
    if (set === 'bench' && n === 'epoxy') { m.color.setHex(0x737b81); m.roughness = .42; m.bumpMap = null; } if (set === 'room' && n === 'panel') m.color.setHex(0x8494a0); if (['scope', 'screen', 'ruler', 'display'].includes(n)) { m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -2; } if (o.lm && !x.glass) { m.lightMap = o.lm; m.lightMapIntensity = o.lmi; baked(m); } if (o.ao) m.aoMap = o.ao; return MC[id] = m;
  };
  K.material = mat; K.baked = baked;
  /* One movable part of an asset as a group of meshes, one per material. swap = { material name: replacement } */
  K.part = (geo, part, set, o = {}, swap = {}) => { const g = new T.Group(); for (const [n, d] of Object.entries(geo[part])) { if (swap[n] === null) continue; const m = swap[n] || mat(n, set, o), x = K.mesh(geoOf(d), m, null, null, !m.transparent && !m.emissiveMap && o.cast !== false); x.name = n; g.add(x); } return g; };
  K.equip = (asset, part, swap) => K.part(AS.equip.geo[asset], part, asset, { ao: K.tex('ao_' + asset) }, Object.assign({}, LAB.prints, swap));
  /* Soft contact shadow baked for one object: a dark card just above the surface. */
  K.contact = (name, w, d, pos, y = .0004) => { const m = K.mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), K.once('ct' + name, () => new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { t: { value: K.tex('ct_' + name) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;void main(){vec2 e=smoothstep(vec2(0.),vec2(.12),u)*smoothstep(vec2(0.),vec2(.12),1.-u);gl_FragColor=vec4(0.,0.,0.,(1.-texture2D(t,u).r)*e.x*e.y*.9);}' })), [pos[0], y, pos[1]], null, false); m.renderOrder = 1; return m; };

  /* ---------- printed labels and rulers ---------- */
  const print = (w, h, draw, o) => new T.MeshStandardMaterial(Object.assign({ map: K.canvasTex(w, h, draw), roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, o)), txt = (g, s, x, y, px, c = '#1b1d1f', wt = 600, al = 'center') => { g.font = `${wt} ${px}px system-ui,"Segoe UI",sans-serif`; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  LAB.txt = txt;
  LAB.makePrints = () => {
    const steel = s => print(512, 128, (g, w, h) => { g.fillStyle = '#35383b'; g.fillRect(0, 0, w, h); txt(g, s, w / 2 + 2, h / 2 + 3, 92, '#0f1011', 700); txt(g, s, w / 2, h / 2, 92, '#c9ccce', 700); }, { metalness: .6, roughness: .5 });
    LAB.prints = {
      ruler: print(4096, 48, (g, w, h) => { g.fillStyle = '#cbc4a8'; g.fillRect(0, 0, w, h); const L = 117, px = w / L; for (let i = 0; i <= L * 2; i++) { const c = i % 2 === 0, k = i / 2 % 10 === 0; g.fillStyle = '#26282a'; g.fillRect(i / 2 * px - .8, 0, 1.7, h * (k ? .5 : c ? .32 : .18)); if (k && i && i / 2 < L - 2) txt(g, String(i / 2), i / 2 * px, h * .74, 23, k ? '#8e2320' : '#26282a', 700); } }, { roughness: .45 }),
      lab250: steel('250 g'), lab500: steel('500 g'), lab20: print(64, 128, (g, w, h) => { g.fillStyle = '#b08d4a'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2); txt(g, '20 g', 0, 0, 40, '#3a2c10', 700); }, { metalness: .7, roughness: .4 }),
      cartlabel: print(512, 132, (g, w, h) => { g.fillStyle = '#c4c8cb'; g.fillRect(0, 0, w, h); txt(g, 'DYNAMICS CART', w / 2, 46, 44, '#22272b', 800); txt(g, 'low-friction ball bearings', w / 2, 98, 30, '#4a5157', 500); }, { metalness: .5, roughness: .4 }),
      caselabel: print(256, 160, (g, w, h) => { g.fillStyle = '#d8d6cc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8e2320'; g.lineWidth = 7; g.strokeRect(8, 8, w - 16, h - 16); txt(g, 'SAMPLE', w / 2, 48, 32, '#26282a', 700); txt(g, 'mass  ?', w / 2, 106, 50, '#8e2320', 800); }),
      winchlabel: print(256, 108, (g, w, h) => { g.fillStyle = '#23272a'; g.fillRect(0, 0, w, h); txt(g, 'CONSTANT FORCE', w / 2, 36, 25, '#cfd4d7', 700); txt(g, 'servo winch  0 – 5 N', w / 2, 74, 22, '#9aa2a8', 500); }), sonarlabel: print(200, 262, (g, w, h) => { g.fillStyle = '#c4c8cb'; g.fillRect(0, 0, w, h); txt(g, 'MOTION', w / 2, 90, 38, '#22272b', 800); txt(g, 'SENSOR', w / 2, 132, 38, '#22272b', 800); txt(g, '0.15 – 8 m', w / 2, 190, 26, '#4a5157', 500); })
    };
  };
  /* A display that is redrawn only when its key changes. */
  K.screen = (px, py, glow = .85) => { const c = document.createElement('canvas'); c.width = px; c.height = py; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; const m = new T.MeshStandardMaterial({ color: 0x020304, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow, roughness: .22, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); let key = null; m.set = (k, draw) => { if (k === key) return; key = k; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0c1013'; g.fillRect(0, 0, px, py); draw(g, px, py); t.needsUpdate = true; }; return m; };

  /* ---------- arrows ---------- */
  K.FORCE = 0xe0304c; K.SPEED = 0x2f86e6; K.ACC = 0xf0a020;
  const AX = new T.Vector3(1, 0, 0), D = new T.Vector3();
  K.vec = (color, r) => {
    const g = new T.Group(), m = new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .55, roughness: .45 }); m.color.multiplyScalar(.35);
    const s = K.mesh(new T.CylinderGeometry(r, r, 1, 20).rotateZ(-Math.PI / 2).translate(.5, 0, 0), m, null, null, false), c = K.mesh(new T.ConeGeometry(r * 2.7, r * 7, 32).rotateZ(-Math.PI / 2).translate(-r * 3.5, 0, 0), m, null, null, false); g.add(s, c);
    g.put = (p, d, L) => { g.visible = L > 1e-4; if (!g.visible) return; const k = Math.min(1, L / (r * 10)); g.position.set(...p); D.set(...d).normalize(); g.quaternion.setFromUnitVectors(AX, D); s.scale.set(Math.max(L - r * 6.5 * k, 1e-5), k, k); c.scale.setScalar(k); c.position.x = L; }; g.visible = false; return g;
  };
  LAB.vecs = (root, r = .0042) => { const o = { F: K.vec(K.FORCE, r), R: K.vec(K.FORCE, r), V: K.vec(K.SPEED, r), A: K.vec(K.ACC, r) }; for (const k in o) root.add(o[k]); o.off = () => { for (const k of 'FRVA') o[k].visible = false; }; return o; };
  /* Clock for motions with a known formula */
  LAB.timed = (s, after) => { const end = () => { s.done = s.t >= s.tmax - 1e-6; if (after) after(); }; s.t = 0; s.done = false; s.restart = () => { s.t = 0; s.done = false; }; s.step = dt => { s.t = Math.min(s.tmax, s.t + dt); end(); }; return s; };
  LAB.script = (p, t) => { for (const [d, v] of p) { if (t < d) return v; t -= d; } return p[p.length - 1][1]; };
  LAB.scriptEnd = p => p.reduce((q, z) => q + z[0], 0);

  /* ---------- graphs on the lab monitor ---------- */
  LAB.graph = (g, x, y, w, h, o) => {
    const Q = 1.42, X = v => x + (v - (o.x0 || 0)) / (o.x1 - (o.x0 || 0)) * w, Y = v => y + h - (v - (o.y0 || 0)) / (o.y1 - (o.y0 || 0)) * h; g.fillStyle = '#10161a'; g.fillRect(x, y, w, h); g.lineWidth = 1.5;
    for (let v = o.x0 || 0; v <= o.x1 + 1e-6; v += o.xs) { g.strokeStyle = 'rgba(150,175,190,.16)'; g.beginPath(); g.moveTo(X(v), y); g.lineTo(X(v), y + h); g.stroke(); if (!o.noX) txt(g, F(v, o.xd || 0), X(v), y + h + 24, 24 * Q, '#9fb0ba', 500); }
    for (let v = o.y0 || 0; v <= o.y1 + 1e-6; v += o.ys) { g.strokeStyle = Math.abs(v) < 1e-9 ? 'rgba(190,210,220,.65)' : 'rgba(150,175,190,.16)'; g.beginPath(); g.moveTo(x, Y(v)); g.lineTo(x + w, Y(v)); g.stroke(); txt(g, F(v, o.yd || 0), x - 12, Y(v), 24 * Q, '#9fb0ba', 500, 'right'); }
    txt(g, o.title, x, y - 30, 29 * Q, '#dbe5ea', 650, 'left'); if (o.xl) txt(g, o.xl, x + w, y + h + 62, 24 * Q, '#9fb0ba', 500, 'right');
    g.save(); g.beginPath(); g.rect(x - 8, y - 8, w + 16, h + 16); g.clip(); for (const s of o.lines) { if (!s.p.length) continue; g.strokeStyle = s.c; g.lineWidth = (s.w || 5) * 1.7; g.lineJoin = 'round'; g.setLineDash(s.dash || []); g.beginPath(); s.p.forEach((p, i) => (i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])))); g.stroke(); g.setLineDash([]); if (s.dot) { const p = s.p[s.p.length - 1]; g.fillStyle = '#fff'; g.beginPath(); g.arc(X(p[0]), Y(p[1]), 11, 0, 7); g.fill(); } }
    for (const s of o.dots || []) { g.fillStyle = s.c; for (const p of s.p) { g.beginPath(); g.arc(X(p[0]), Y(p[1]), (s.r || 10) * 1.3, 0, 7); g.fill(); } } g.restore(); return { X, Y };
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
    if (key) { const k = new T.DirectionalLight(0xfff1e0, key), L = span; k.position.set(tgt[0] - L * .35, tgt[1] + L * 1.15, tgt[2] + L * .55); k.target.position.set(...tgt); s.add(k.target); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); const c = k.shadow.camera; c.left = -L * .56; c.right = L * .56; c.top = L * .4; c.bottom = -L * .4; c.near = L * .2; c.far = L * 2.4; k.shadow.bias = -.0006; k.shadow.normalBias = L * .0009; k.shadow.radius = 3; s.add(k); }
    return { scene: s, root };
  };
  const plain = s => s.scene.traverse(o => { if (o.isDirectionalLight) o.castShadow = false; });
  E.setSim = s => { sim = s; bgKey = ''; if (s && lvl > 2) plain(s); overlay.textContent = ''; moved = false; if (s) { s.labels.forEach(l => { l.el = null; }); quad.material.uniforms.exposure.value = s.exposure || 1.75; E.home(true); } E.dirty = true; };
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
    if (sim) { const b = sim.cam.box || [-2.7, 3.3, .04, 1.8, -1.25, 3.75], p = cam.position, x = p.x, y = p.y, z = p.z; p.set(K.clamp(x, b[0], b[1]), K.clamp(y, b[2], b[3]), K.clamp(z, b[4], b[5])); if (p.x !== x || p.y !== y || p.z !== z) cam.lookAt(ctl.target); } // stay inside the building
  };
  const pass = (src, dst, x, y) => { blur.material.uniforms.t.value = src.texture; blur.material.uniforms.d.value.set(x, y); R.setRenderTarget(dst); blur.render(R); };
  E.render = () => {
    if (!sim || E.lost) return; const w = rt.width, h = rt.height; R.info.reset(); cam.aspect = W / H; const [a, b] = insets(); cam.setViewOffset(W, H, 0, (b - a) / 2, W, H); { const d = cam.position.distanceTo(ctl.target); cam.near = d * .12; cam.far = sim.cam.view || d + 6; } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (sim.bg) { // the room is fixed, so it is drawn again only when the view changes
      const e = cam.matrixWorld.elements, key = w + '|' + h + '|' + cam.fov + '|' + Array.from(e, x => x.toFixed(5)).join(); if (key !== bgKey) { bgKey = key; const n = cam.near, f = cam.far; cam.near = .06; cam.far = 14; cam.updateProjectionMatrix(); R.setRenderTarget(bgA); R.clear(); R.render(sim.bg, cam); cam.near = n; cam.far = f; cam.updateProjectionMatrix(); const s = .0011 * (sim.soft === undefined ? 1 : sim.soft); pass(bgA, bgB, s * h / w, 0); pass(bgB, bgA, 0, s); }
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
/* ===== models/laboratory ===== */
/* The room, the bench and the apparatus. Lengths are in metres; the bench top is y = 0. */
(function () {
  const LAB = window.LAB, K = LAB.kit, E = LAB.engine, T = THREE, F = LAB.fmt, AS = window.LAB_ASSETS;
  LAB.G = 9.8; LAB.RAIL = .0486; const RAIL = LAB.RAIL, HALF = .6;
  LAB.C = { F: '#ff5d73', V: '#5aa9ff', A: '#ffb84a', T: '#dbe5ea', M: '#9fb0ba', W: '#6fe3d0' };
  const lit = (geo, part, set, k) => { const A = AS[set === 'hall' ? 'hall' : 'room']; return K.part(geo, part, set, { lm: K.tex('lm_' + set, true), lmi: A.max[set] * (k || 1), cast: false }); };
  const room = () => K.once('roomscene', () => { const s = new T.Scene(); s.userData.env = 'env'; s.environment = E.env('env', 30); E.scenes.add(s); s.add(lit(AS.room.geo.room, 'shell', 'room'), lit(AS.room.geo.room, 'room', 'room')); s.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.matrixAutoUpdate = false; } }); return s; });

  /* Printed labels for the new apparatus */
  const base = LAB.makePrints; LAB.makePrints = () => {
    base(); const t = LAB.txt, print = (w, h, draw, o) => new T.MeshStandardMaterial(Object.assign({ map: K.canvasTex(w, h, draw), roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, o)), plate = (c, w, h, L) => print(w, h, g => { g.fillStyle = c; g.fillRect(0, 0, w, h); L.forEach(a => t(g, ...a)); });
    Object.assign(LAB.prints, {
      lab05: print(512, 134, (g, w, h) => { g.fillStyle = '#c9cdd0'; g.fillRect(0, 0, w, h); t(g, '1 kg', w / 2, h / 2 + 4, 112, '#14283f', 800); }, { metalness: .4, roughness: .42 }),
      vruler: print(112, 2400, (g, w, h) => { g.fillStyle = '#e4e2d8'; g.fillRect(0, 0, w, h); for (let i = 0; i <= 120; i++) { const y = h - i * 20, c = i % 2 === 0, d = i % 20 === 0; g.fillStyle = d ? '#8e2320' : '#26282a'; g.fillRect(0, y - (d ? 2.5 : 1.2), w * (d ? .5 : c ? .3 : .16), d ? 5 : 2.4); if (d && i < 120) t(g, String(i / 2), w * .72, i ? y : y - 22, 40, '#8e2320', 800); } }),
      gantlabel: plate('#1d2226', 448, 288, [['XZ GANTRY', 224, 84, 58, '#dfe5e8', 800], ['max. load 5 kg', 224, 158, 40, '#9aa5ac', 500], ['EMERGENCY STOP', 224, 236, 40, '#e0b43c', 700]]),
      hoistlabel: plate('#23282c', 660, 240, [['ELECTRIC HOIST', 330, 84, 66, '#dfe5e8', 800], ['load 0 – 5 kg', 330, 170, 48, '#9aa5ac', 500]]),
      celllabel: plate('#c4c8cb', 100, 300, []), sledlabel: plate('#d8d2c0', 832, 208, [['LOAD SLED  0.5 kg', 416, 112, 86, '#2a2018', 800]])
    });
    const cl = LAB.prints.celllabel, c = K.canvasTex(100, 300, (g, w, h) => { g.fillStyle = '#c4c8cb'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2); t(g, 'FORCE 50 N', 0, 0, 44, '#1b1d1f', 800); }); cl.map = c;
  };

  /* Bench scene. off = shift of the apparatus along the bench. */
  LAB.bench = (off = 0) => {
    const { scene, root } = E.stage('env', 2.3, .9, [off, .2, 0]), s = { scene, root, bg: room(), mirror: 0, hide: [], off, t: 0, done: false }; root.position.x = off;
    const b = lit(AS.room.geo.bench, 'bench', 'bench'); b.children.forEach(m => { if (m.name === 'epoxy') E.polish(m.material); }); scene.add(b); s.hide.push(b);
    s.shade = (n, w, d, x, z, y, par) => { const c = K.contact(n, w, d, [x, z], y); (par || root).add(c); if (!par) s.hide.push(c); return c; };
    s.add = (asset, part, x = 0, y = 0, z = 0, swap) => { const g = K.equip(asset, part, swap); g.position.set(x, y, z); root.add(g); return g; };
    s.track = (z = 0) => { s.add('track', 'track', 0, 0, z); s.shade('track', 1.36, .26, 0, z); };
    s.monitor = (x = 0, z = -.27, ry = 0) => { const m = K.screen(1180, 692), g = s.add('monitor', 'monitor', x, 0, z, { screen: m }); g.rotation.y = ry; s.shade('monitor', .36, .3, x, z - .03); return m; };
    s.scale = x => { s.add('lift', 'scale', x, 0, -.03); s.shade('scale', .18, .18, x, -.035); };
    s.pad = x => { s.add('lift', 'pad', x, 0, 0); s.shade('pad', .28, .28, x, 0); };
    return s;
  };
  /* A cart on four turning wheels. set(x) places it; x is the middle of the cart along the track. */
  LAB.cart = (s, z = 0) => {
    const g = new T.Group(); g.add(K.equip('cart', 'body')); const w = []; for (const x of [-.055, .055]) for (const q of [-1, 1]) { const p = new T.Group(); p.add(K.equip('cart', 'wheel')); p.position.set(x, .0125, q * .0365); g.add(p); w.push(p); }
    g.add(K.contact('cart', .19, .098, [0, 0], .0017)); g.position.set(0, RAIL, z); s.root.add(g); g.set = x => { g.position.x = x; for (const p of w) p.rotation.z = -x / .0125; }; return g;
  };
  /* The felt-bottomed sled on its runway */
  LAB.sled = s => { s.add('runway', 'board'); s.shade('runway', 1.52, .28, .02, 0); const g = new T.Group(); g.add(K.equip('runway', 'sled'), K.contact('sled', .20, .115, [0, 0], .0005)); g.position.set(0, RAIL, 0); s.root.add(g); g.set = x => { g.position.x = x; }; return g; };
  /* Stack of steel blocks */
  LAB.stack = (par, max, x, y0) => { const it = []; for (let i = 0; i < max; i++) { const p = K.equip('weights', 'block'); p.position.set(x, y0 + i * .0153, 0); par.add(p); it.push(p); } return n => it.forEach((p, i) => { p.visible = i < n; }); };
  /* Straight cord between two points */
  LAB.cord = (root, r = .0008, c = 0xd8d4c4) => { const m = K.mesh(new T.CylinderGeometry(r, r, 1, 10).rotateZ(Math.PI / 2).translate(.5, 0, 0), new T.MeshStandardMaterial({ color: c, roughness: .6, metalness: c === 0xd8d4c4 ? 0 : .8 }), null, null); root.add(m); const D = new T.Vector3(), X = new T.Vector3(1, 0, 0); m.set = (a, b) => { D.set(b[0] - a[0], b[1] - a[1], 0); m.scale.set(D.length() || 1e-5, 1, 1); m.position.set(...a); m.quaternion.setFromUnitVectors(X, D.normalize()); }; return m; };
  const readout = (scr, v, w = 86) => { const t = v === null ? '?' : F(v, 1); scr.set(t, (g, W, H) => { g.fillStyle = '#0b1512'; g.fillRect(0, 0, W, H); LAB.txt(g, t + ' N', W / 2, H / 2 + 4, w, '#9df0c0', 700); }); };
  /* Servo winch that pulls through a force sensor on the sled */
  LAB.winch = (s, sled, X) => {
    s.add('winch', 'frame', X, 0, 0); s.shade('winch', .2, .2, X + .05, 0); const sp = s.add('winch', 'spool', X + .05, .0758, 0), cord = LAB.cord(s.root), scr = K.screen(256, 148, 1.1); sled.add(K.equip('sensor', 'sensor', { display: scr }));
    return { set(x, f) { sp.rotation.z = -x / .014; cord.set([x + .0962, .0898, 0], [X + .05, .0898, 0]); readout(scr, f); } };
  };
  /* Overhead gantry. kind 'hoist' lifts a load on a steel cable; kind 'mast' carries a vertical arm. */
  const TOP = .8505, CELL = .2268, HOOK = .1648;
  LAB.gantry = (s, kind) => {
    s.add('gantry', 'frame'); for (const q of [-1, 1]) s.shade('gbase', .30, .50, q * .80, -.085); const scr = K.screen(256, 140, 1.1), g = new T.Group(); g.add(K.equip('gantry', 'trolley'), K.equip('gantry', kind === 'mast' ? 'guide' : 'hoist', { display: scr })); s.root.add(g);
    if (kind === 'mast') { // the force sensor turns to point along the cord
      const m = K.equip('gantry', 'mast'), c = K.equip('lift', 'cell'), cord = LAB.cord(s.root, .0011); s.root.add(m, c);
      return { set(hx, hy, th, L, f) { const x = hx + L * Math.cos(th), y = hy + L * Math.sin(th); g.position.x = x; m.position.set(x, y, 0); c.position.set(x, y, 0); c.rotation.z = Math.atan2(Math.cos(th), -Math.sin(th)); cord.set([hx, hy, 0], [hx + (L - .083) * Math.cos(th), hy + (L - .083) * Math.sin(th), 0]); readout(scr, f, 76); } };
    }
    const piv = new T.Group(), ld = new T.Group(), rig = new T.Group(), hang = K.equip('lift', 'hanger'), slabs = [], box = K.equip('case', 'case'), hook = K.equip('lift', 'hook'), cell = K.equip('lift', 'cell'), cab = LAB.cord(piv, .0012, 0x9aa0a4); piv.position.y = TOP; g.add(piv); piv.add(ld); ld.add(hang, box, rig); rig.add(hook, cell); cell.position.y = CELL - HOOK; box.scale.setScalar(1.6); box.visible = false;
    for (let i = 0; i < 4; i++) { const p = K.equip('lift', 'slab'); p.position.y = .0240 * (i + 1); p.rotation.y = [.5, 2.4, 4.0, 5.6][i]; hang.add(p); slabs.push(p); }
    /* y = height of the bottom of the load, n = number of 1 kg pieces (0 = sealed case), lean = angle of the cable while the trolley speeds up */
    return { set(x, y, n, f, lean = 0) { const h = n ? HOOK : HOOK + LAB.CASE; g.position.x = x; piv.rotation.z = -lean; ld.position.y = y - TOP; hang.visible = n > 0; box.visible = !n; slabs.forEach((p, i) => { p.visible = i < n - 1; }); rig.position.y = h; cab.set([0, y - TOP + h + CELL - HOOK + .083, 0], [0, .004, 0]); readout(scr, f, 76); } };
  };
  LAB.CASE = -.071;
  /* Light panel whose area is the work: one side is the displacement, the other the force. Cells are 0.1 m wide in displacement. */
  LAB.area = root => {
    const m = K.mesh(new T.PlaneGeometry(1, 1).translate(.5, .5, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { n: { value: new T.Vector2(1, 1) }, px: { value: new T.Vector2(1, 1) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec2 n,px;void main(){vec2 c=u*n,d=abs(fract(c-.5)-.5)/max(fwidth(c),vec2(1e-5)),e=min(u,1.-u)/max(fwidth(u),vec2(1e-5));float g=1.-smoothstep(.4,1.3,min(d.x,d.y)),b=1.-smoothstep(1.2,2.4,min(e.x,e.y));gl_FragColor=vec4(vec3(.10,.78,.66)*(.55+.5*g+1.1*b),.24+.30*g+.6*b);}' }), null, null, false); m.receiveShadow = false; m.renderOrder = 2; root.add(m); m.material.extensions.derivatives = true;
    m.set = (x, y, z, w, h, nx, ny) => { m.visible = w > 1e-4 && h > 1e-4; m.position.set(x, y, z); m.scale.set(Math.max(w, 1e-5), Math.max(h, 1e-5), 1); m.material.uniforms.n.value.set(nx, ny); }; return m;
  };
  /* Slow, steady motion through D with gentle start and stop: at(t) gives s, v and a. */
  LAB.glide = (D, V0 = .22, r = .6) => { const V = Math.min(V0, D / r), T = 2 * r + (D - V * r) / V, up = t => { const u = t / r; return [V * r * (u * u * u - u * u * u * u / 2), V * u * u * (3 - 2 * u), V * 6 * u * (1 - u) / r]; }; return { T, at(t) { t = K.clamp(t, 0, T); if (t < r) { const q = up(t); return { s: q[0], v: q[1], a: q[2] }; } if (t > T - r) { const q = up(T - t); return { s: D - q[0], v: q[1], a: -q[2] }; } return { s: V * r / 2 + V * (t - r), v: V, a: 0 }; } }; };
  /* Force-displacement graph with the work shaded */
  LAB.fsGraph = (g, x, y, w, h, o) => { const Z = LAB.graph(g, x, y, w, h, { title: o.title || 'Force (N)', xl: 'displacement (m)', x1: o.x1, xs: o.xs, xd: 1, y1: o.y1, ys: o.ys, yd: 0, lines: [] }); if (o.s > .0005) { const X = Z.X(o.s), Y = Z.Y(o.f); g.fillStyle = 'rgba(111,227,208,.30)'; g.fillRect(x, Y, X - x, y + h - Y); g.strokeStyle = LAB.C.F; g.lineWidth = 10; g.beginPath(); g.moveTo(x, Y); g.lineTo(X, Y); g.stroke(); g.strokeStyle = LAB.C.W; g.lineWidth = 3; g.beginPath(); g.moveTo(X, Y); g.lineTo(X, y + h); g.stroke(); } };
  LAB.big = (g, x, y, head, val, c) => { LAB.txt(g, head, x, y, 37, LAB.C.M, 650); LAB.txt(g, val, x, y + 66, 76, c, 750); };
  LAB.cm = d => Math.round(d * 100) / 100; // work is worked out from the displacement as it is shown
  LAB.J = v => F(v, 2) + ' J'; LAB.sJ = v => (v > .004 ? '+' : '') + F(v, 2) + ' J';
})();
/* ===== tabs/1-force x displacement ===== */
/* A winch pulls a sled at steady speed. The friction of the sled sets the pull: 1.0 N for each 0.5 kg. */
(function () {
  const LAB = window.LAB, K = LAB.kit, F = LAB.fmt, C = LAB.C, X0 = -.5, T0 = .5, kF = .024, pull = n => n + 1; let log = [];
  LAB.tabs.push({
    nav: 'What is work?', title: 'Work = force × displacement', startLabel: 'Pull the sled', table: true, tableTitle: 'Your trials', hold: 3,
    explain: 'In science, work is done when a force moves an object. The winch pulls the sled along the board. Change the force or the displacement and see how much work is done.',
    params: [{ key: 'n', type: 'range', label: 'Pulling force F', min: 0, max: 4, step: 1, fmt: v => pull(v) + '.0 N', def: 1, physical: true }, { key: 'd', type: 'range', label: 'Displacement s', min: .2, max: 1, step: .1, dec: 1, unit: 'm', def: 1, physical: true }],
    reads: [{ k: 'f', label: 'Force F', c: 'amber' }, { k: 's', label: 'Displacement s', c: 'cyan' }, { k: 'w', label: 'Work done W', c: 'net' }, { k: 'm', label: 'Sled and blocks' }],
    steps: ['Set the force to 1.0 N and the displacement to 1.0 m. Pull the sled.', 'Read the work. This is one joule.', 'Double the force and pull again. What happens to the work?', 'Halve the displacement. What happens now?'],
    remember: ['Work done = force × displacement in the direction of the force: W = F × s.', 'The unit of work is the joule (J). 1 J = 1 N × 1 m.', 'More force or more displacement means more work.'],
    auto: [{ set: { n: 0, d: 1 }, say: '1 N through 1 m: the work done is 1 joule.' }, { set: { n: 1, d: 1 }, say: 'Twice the force: twice the work.' }, { set: { n: 1, d: .5 }, say: 'Half the displacement: half the work.' }, { set: { n: 4, d: 1 }, say: '5 N through 1 m: 5 joules.' }],
    note: 'Simplified: steady friction and steady speed. Heavier sleds need more pull. Each light cell is 0.1 J.',
    build() {
      const s = LAB.bench(-.06), sl = LAB.sled(s), wi = LAB.winch(s, sl, .70), st = LAB.stack(sl, 4, -.036, .0264), mon = s.monitor(.06, -.27), ar = LAB.area(s.root), A = LAB.vecs(s.root);
      Object.assign(s, {
        cam: { target: [.01, .205, 0], dir: [-.10, .30, 1], w: 1.56, h: .68, wNarrow: 1.46, far: 3.7, floor: .05 }, clear() { log = []; }, manual() { log = []; s.reset(); },
        reset() { s.g = LAB.glide(s.P.d, .26); s.tmax = T0 + s.g.T; s.restart(); },
        sync() {
          const q = s.g.at(s.t - T0), x = s.x = X0 + q.s, f = s.f = pull(s.P.n), go = s.go = s.t > T0 && !s.done; s.d = s.done ? s.P.d : q.s; s.w = f * LAB.cm(s.d); sl.set(x); st(s.P.n); wi.set(x, go ? f : 0); A.off();
          if (go || !s.t) A.F.put([x + .1, .0898, .012], [1, 0, 0], .05 + f * .03); if (s.d > .01) A.V.put([X0, LAB.RAIL + .006, .092], [1, 0, 0], s.d); ar.set(X0, LAB.RAIL, -.080, s.d, f * kF, s.d * 10, f);
          mon.set([f, s.d.toFixed(3), s.P.d].join(), (g, w, h) => { LAB.fsGraph(g, 100, 74, w * .55, h - 170, { x1: 1, xs: .2, y1: 6, ys: 1, s: s.d, f }); const c = w * .82; LAB.big(g, c, 90, 'FORCE', F(f, 1) + ' N', C.F); LAB.big(g, c, 262, 'DISPLACEMENT', F(s.d, 2) + ' m', C.V); LAB.big(g, c, 434, 'WORK', LAB.J(s.w), C.W); LAB.txt(g, 'shaded area = work', c, 570, 30, C.M, 600); });
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.t - T0) + ' s',
        read() { const f = F(s.f, 1), d = F(s.d, 2); return { r: { f: (s.go || !s.t ? f : '0.0') + ' N', s: d + ' m', w: LAB.J(s.w), m: F(.5 * (s.P.n + 1), 1) + ' kg' }, table: { head: ['F (N)', 's (m)', { t: 'W (J)', c: 'net' }], rows: log.length ? log.map(r => [F(r[0], 1), F(r[1], 1), F(r[0] * r[1], 2)]) : [['–', '–', '–']] }, verdict: !s.t ? ['equation', 'W = F × s', `How much work will ${f} N do through ${F(s.P.d, 1)} m?`] : [s.done ? 'equation rest' : 'equation', `${f} N × ${d} m = ${LAB.J(s.w)}`, s.done ? (s.f === 1 && s.P.d === 1 ? 'This is the meaning of one joule.' : 'The displacement is in the direction of the force, so W = F × s.') : 'The work grows as the sled moves.'] }; },
        labels: [{ cls: 'amber', pr: 7, text: () => A.F.visible ? `Force ${F(s.f, 1)} N` : '', at: v => v.set(s.x + .15 + s.f * .015, .092, .012), lift: 14 }, { cls: 'cyan', pr: 6, text: () => s.d > .06 ? `Displacement ${F(s.d, 2)} m` : '', at: v => v.set(X0 + s.d / 2, LAB.RAIL, .092), lift: -40 }, { cls: 'teal', pr: 5, text: () => s.d > .12 ? `Work ${LAB.J(s.w)}` : '', at: v => v.set(X0 + s.d * .3, LAB.RAIL + s.f * kF, -.08), lift: 14 }, { pr: 4, text: () => s.t ? '' : 'Force sensor', at: v => v.set(s.x + .047, LAB.RAIL + .02, .02), lift: -52 }, { pr: 3, text: () => s.t ? '' : 'Winch', at: v => v.set(.75, .1, 0) }, { pr: 2, text: () => s.t || s.P.n > 3 ? '' : 'Sled', at: v => v.set(s.x - .04, LAB.RAIL + .03 + s.P.n * .0153, 0) }]
      }); LAB.timed(s, () => { if (s.done && LAB.app.mode === 'manual' && !log.some(r => r[0] === s.f && r[1] === s.P.d)) { log.push([s.f, s.P.d]); if (log.length > 6) log.shift(); } }); return s;
    }
  });
})();

/* ===== tabs/2-lifting ===== */
/* An electric hoist lifts a load at steady speed, so the upward pull equals the weight. */
(function () {
  const LAB = window.LAB, F = LAB.fmt, C = LAB.C, T0 = .5, Y0 = .012, LX = -.24, kF = .0052; let log = [];
  LAB.tabs.push({
    nav: 'Lifting', title: 'Work done in lifting', startLabel: 'Lift the load', table: true, tableTitle: 'Your trials', hold: 3,
    explain: 'To lift a load slowly and steadily, the hoist must pull up with a force equal to the weight of the load. The displacement is the height.',
    params: [{ key: 'n', type: 'range', label: 'Mass of the load m', min: 1, max: 5, step: 1, fmt: v => v + ' kg', def: 1, physical: true }, { key: 'd', type: 'range', label: 'Height h', min: .1, max: .5, step: .1, dec: 1, unit: 'm', def: .5, physical: true }],
    reads: [{ k: 'f', label: 'Lifting force = m × g', c: 'amber' }, { k: 's', label: 'Height reached', c: 'cyan' }, { k: 'w', label: 'Work done by the hoist', c: 'net' }, { k: 'm', label: 'Mass of the load' }],
    steps: ['Set the mass to 1 kg and the height to 0.5 m.', 'Work out the weight: mass × 9.8. Then multiply by the height.', 'Lift the load and check your answer.', 'Double the mass, then change the height. Compare the work.'],
    remember: ['The force needed to lift steadily is the weight: F = m × g, with g = 9.8 m/s².', 'Work done in lifting: W = m × g × h.', 'A heavier load or a greater height needs more work.'],
    auto: [{ set: { n: 1, d: .5 }, say: '1 kg lifted 0.5 m: 9.8 N × 0.5 m = 4.90 J.' }, { set: { n: 2, d: .5 }, say: 'Twice the mass: twice the work.' }, { set: { n: 2, d: .2 }, say: 'A smaller height: less work.' }],
    note: 'Simplified: steady speed, light cable. g = 9.8 m/s². Each light cell is 1 J (10 N × 0.1 m).',
    build() {
      const s = LAB.bench(), ga = LAB.gantry(s, 'hoist'); s.pad(LX); s.scale(LX - .13); const mon = s.monitor(.40, -.14, -.12), ar = LAB.area(s.root), A = LAB.vecs(s.root);
      Object.assign(s, {
        cam: { target: [.03, .455, 0], dir: [-.14, .16, 1], w: 1.30, h: .99, wNarrow: 1.12, far: 3.7, floor: .05 }, clear() { log = []; }, manual() { log = []; s.reset(); },
        reset() { s.g = LAB.glide(s.P.d, .16); s.tmax = T0 + s.g.T; s.restart(); },
        sync() {
          const d = s.d = s.done ? s.P.d : s.g.at(s.t - T0).s, f = s.f = s.P.n * LAB.G, y = s.y = Y0 + d; s.w = f * LAB.cm(d); ga.set(LX, y, s.P.n, s.t > T0 ? f : 0); A.off(); if (s.t > T0 || !s.t) A.F.put([LX + .034, y + .21, .02], [0, 1, 0], .05 + f * .003); if (d > .01) A.V.put([LX + .092, Y0, .03], [0, 1, 0], d); ar.set(LX + .118, Y0, -.005, f * kF, d, f / 10, d * 10);
          mon.set([f, d.toFixed(3)].join(), (g, w, h) => { LAB.fsGraph(g, 110, 74, w * .54, h - 170, { x1: .5, xs: .1, y1: 50, ys: 10, s: d, f }); const c = w * .82; LAB.big(g, c, 90, 'FORCE', F(f, 1) + ' N', C.F); LAB.big(g, c, 262, 'HEIGHT', F(d, 2) + ' m', C.V); LAB.big(g, c, 434, 'WORK', LAB.J(s.w), C.W); LAB.txt(g, 'shaded area = work', c, 570, 30, C.M, 600); });
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.t - T0) + ' s',
        read() { const m = F(s.P.n, 0), f = F(s.f, 1), d = F(s.d, 2); return { r: { f: f + ' N ↑', s: d + ' m', w: LAB.J(s.w), m: m + ' kg' }, table: { head: ['m (kg)', 'F (N)', 'h (m)', { t: 'W (J)', c: 'net' }], rows: log.length ? log.map(r => [F(r[0], 0), F(r[0] * 9.8, 1), F(r[1], 1), F(r[0] * 9.8 * r[1], 2)]) : [['–', '–', '–', '–']] }, verdict: !s.t ? ['equation', 'W = m × g × h', `Weight = ${m} kg × 9.8 m/s² = ${f} N. How much work is needed for ${F(s.P.d, 1)} m?`] : [s.done ? 'equation rest' : 'equation', `${f} N × ${d} m = ${LAB.J(s.w)}`, 'The force and the displacement both point up, so the hoist does positive work.'] }; },
        labels: [{ cls: 'amber', pr: 7, text: () => A.F.visible ? `Force ${F(s.f, 1)} N` : '', at: v => v.set(LX + .034, s.y + .27 + s.f * .003, .02), lift: 6 }, { cls: 'teal', pr: 6, text: () => s.d > .06 ? `Work ${LAB.J(s.w)}` : '', at: v => v.set(LX + .118 + s.f * kF, Y0 + s.d, 0), lift: 8 }, { cls: 'cyan', pr: 5, text: () => s.d > .06 ? `Height ${F(s.d, 2)} m` : '', at: v => v.set(LX + .092, Y0 + .02, .03), lift: -34 }, { pr: 4, text: () => s.t ? '' : F(s.P.n, 0) + ' kg', at: v => v.set(LX + .06, s.y + .02, .03), lift: -30 }, { pr: 3, text: () => s.t ? '' : 'Electric hoist', at: v => v.set(LX, .92, .02), lift: 30 }, { pr: 2, text: () => s.t ? '' : 'Ruler (cm)', at: v => v.set(LX - .13, .6, -.03), lift: 4 }]
      }); LAB.timed(s, () => { if (s.done && LAB.app.mode === 'manual' && !log.some(r => r[0] === s.P.n && r[1] === s.P.d)) { log.push([s.P.n, s.P.d]); if (log.length > 6) log.shift(); } }); return s;
    }
  });
})();

/* ===== shared: the hoist moves a load up, down, sideways or holds it ===== */
(function () {
  const LAB = window.LAB, F = LAB.fmt, C = LAB.C, T0 = .5, LX = -.26, HOLD = 3;
  LAB.MOVES = { lift: { n: 'Lift', sg: 1, dir: [0, 1, 0], w: 'up' }, hold: { n: 'Hold still', sg: 0, dir: [0, 0, 0], w: '' }, carry: { n: 'Carry sideways', sg: 0, dir: [1, 0, 0], w: 'sideways' }, lower: { n: 'Lower', sg: -1, dir: [0, -1, 0], w: 'down' } };
  LAB.mover = s => { // s.q() returns { mv, d, n, m }: motion, distance, number of pieces (0 = sealed case), mass
    const ga = LAB.gantry(s, 'hoist'), A = LAB.vecs(s.root); s.scale(LX - .13); s.A = A;
    s.plan = () => { const q = s.q(); s.g = LAB.glide(q.d, q.mv === 'carry' ? .2 : .16, q.mv === 'carry' ? 1 : .6); s.tmax = T0 + (q.mv === 'hold' ? HOLD : s.g.T); s.restart(); };
    s.move = () => {
      const q = s.q(), M = LAB.MOVES[q.mv], f = s.f = q.m * LAB.G, z = s.g.at(s.t - T0), d = s.d = q.mv === 'hold' ? 0 : s.done ? q.d : z.s, y0 = q.mv === 'lower' ? .08 + q.d : q.mv === 'lift' ? .08 : .22, x = s.x = LX + (q.mv === 'carry' ? d : 0), y = s.y = y0 + M.sg * d;
      s.w = M.sg * f * LAB.cm(d); ga.set(x, y, q.n, s.secret && s.secret() ? null : f, q.mv === 'carry' && !s.done ? Math.atan(z.a / LAB.G) : 0); A.off(); const L = .05 + f * .0025; A.F.put([x + .034, y + .20, .02], [0, 1, 0], L); A.R.put([x, y - .004, .02], [0, -1, 0], L * .9); if (d > .01) A.V.put([x - M.dir[0] * d + (M.sg ? .094 : 0), (q.mv === 'carry' ? y + .05 : y - M.sg * d + .05), .066], M.dir, d); s.top = y + .20 + L;
    };
    s.moveLabels = [{ cls: 'amber', pr: 7, text: () => `Cable pulls ${F(s.f, 1)} N`, at: v => v.set(s.x + .034, s.top, .02), lift: 6 }, { cls: 'amber', pr: 4, text: () => s.hideW ? '' : `Weight ${F(s.f, 1)} N`, at: v => v.set(s.x, s.y - .03 - s.f * .002, .02), lift: -30 }, { cls: 'cyan', pr: 6, text: () => s.d > .06 ? `Displacement ${F(s.d, 2)} m` : '', at: v => { const q = s.q(); if (q.mv === 'carry') v.set(s.x - s.d - .05, s.y + .05, .080); else v.set(s.x + .215, s.y + .05 - LAB.MOVES[q.mv].sg * s.d / 2, .080); }, lift: 8 }];
    return ga;
  };
  /* Picture of the force and the displacement for the monitor */
  LAB.arrow = (g, x, y, dx, dy, c, w = 16) => { const L = Math.hypot(dx, dy); if (L < 2) return; const ux = dx / L, uy = dy / L, a = w * 2.4; g.strokeStyle = g.fillStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx - ux * a, y + dy - uy * a); g.stroke(); g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx - ux * a - uy * a * .62, y + dy - uy * a + ux * a * .62); g.lineTo(x + dx - ux * a + uy * a * .62, y + dy - uy * a - ux * a * .62); g.fill(); };

  /* ===== tabs/3-positive, negative and zero work ===== */
  const got = {}, WHY = { lift: 'same direction', hold: 'no displacement', carry: 'at right angles', lower: 'opposite directions' };
  LAB.tabs.push({
    nav: 'Positive, negative, zero', title: 'Is work done or not?', startLabel: 'Start the motion', table: true, tableTitle: 'Compare the motions', hold: 3.2,
    explain: 'The cable always pulls the load up. Whether this pull does work depends on how the load moves. Predict first, then test.',
    params: [{ key: 'mv', type: 'choice', label: 'Motion of the load', def: 'lift', physical: true, options: Object.entries(LAB.MOVES).map(([v, o]) => ({ v, label: o.n })) }, { key: 'n', type: 'range', label: 'Mass of the load', min: 1, max: 5, step: 1, fmt: v => v + ' kg', def: 2, physical: true }, { key: 'd', type: 'range', label: 'Distance to move', min: .1, max: .4, step: .1, dec: 1, unit: 'm', def: .4, physical: true, show: s => s.P.mv !== 'hold' }],
    reads: [{ k: 'f', label: 'Pull of the cable', c: 'amber' }, { k: 's', label: 'Displacement', c: 'cyan' }, { k: 'w', label: 'Work done by the cable', c: 'net' }, { k: 'g', label: 'Work done by gravity' }],
    steps: ['Choose Hold still. The cable pulls, but is work done?', 'Choose Carry sideways. Compare the directions of the two arrows.', 'Choose Lift, then Lower. Look at the sign of the work.', 'Fill the table with all four motions.'],
    remember: ['Force and displacement in the same direction: positive work.', 'Force and displacement in opposite directions: negative work.', 'No displacement, or a displacement at right angles to the force: zero work.'],
    auto: [{ set: { mv: 'lift', n: 2, d: .4 }, say: 'Lift: the pull and the displacement point the same way.' }, { set: { mv: 'hold', n: 2, d: .4 }, say: 'Hold still: a force, but no displacement, so no work.' }, { set: { mv: 'carry', n: 2, d: .4 }, say: 'Carry sideways: the pull is at right angles, so it does no work.' }, { set: { mv: 'lower', n: 2, d: .4 }, say: 'Lower: the pull points against the displacement.' }],
    note: 'Simplified: slow, steady motion, so the pull equals the weight. Starting and stopping effects are left out.',
    build() {
      const s = LAB.bench(); LAB.mover(s); const mon = s.monitor(.42, -.15, -.12);
      Object.assign(s, {
        cam: { target: [.03, .455, 0], dir: [-.10, .15, 1], w: 1.30, h: .99, wNarrow: 1.12, far: 3.7, floor: .05 }, q: () => ({ mv: s.P.mv, d: s.P.d, n: s.P.n, m: s.P.n }), clear() { for (const k in got) delete got[k]; }, manual() { s.clear(); s.reset(); }, reset() { s.plan(); },
        sync() {
          s.move(); const mv = s.P.mv, M = LAB.MOVES[mv];
          mon.set([mv, s.f, s.d.toFixed(3), s.t > T0].join(), (g, w, h) => { const x = w * .25, y = 390; LAB.txt(g, M.n, x, 60, 46, C.T, 750); g.fillStyle = '#4a6a8a'; g.fillRect(x - 60, y - 40, 120, 80); LAB.arrow(g, x, y - 44, 0, -210, C.F); LAB.txt(g, 'pull', x - 78, y - 160, 38, C.F, 700); if (M.w) { const a = mv === 'carry' ? [66, 0, 190, 0] : [92, M.sg * 90, 0, -M.sg * 190]; LAB.arrow(g, x + a[0], y + a[1], a[2], a[3], C.V); LAB.txt(g, 'displacement', mv === 'carry' ? x + 170 : x + 118, mv === 'carry' ? y + 62 : y + 10, 36, C.V, 700, mv === 'carry' ? 'center' : 'left'); } LAB.txt(g, WHY[mv], x, h - 60, 42, C.A, 700); const c = w * .76; LAB.big(g, c, 90, 'PULL', F(s.f, 1) + ' N', C.F); LAB.big(g, c, 262, 'DISPLACEMENT', F(s.d, 2) + ' m', C.V); LAB.txt(g, 'WORK BY THE PULL', c, 434, 32, C.M, 650); LAB.txt(g, LAB.sJ(s.w), c, 510, 84, C.W, 800); });
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.t - T0) + ' s',
        read() {
          const mv = s.P.mv, on = s.t > T0, f = F(s.f, 1), d = F(s.d, 2), v = !on ? ['equation', LAB.MOVES[mv].n + ': your prediction?', 'Will the work done by the cable be positive, negative or zero?'] : { lift: ['equation rest', `Positive work: ${LAB.sJ(s.w)}`, `The pull and the displacement point the same way: ${f} N × ${d} m.`], hold: ['equation', 'Zero work: 0 J', 'The load does not move, so s = 0. Holding a bag tires your muscles, but you do no work on the bag.'], carry: ['equation', 'Zero work: 0 J', 'The pull is upward and the displacement is sideways. They are at right angles.'], lower: ['equation', `Negative work: ${LAB.sJ(s.w)}`, `The pull is upward but the load moves down: −(${f} N × ${d} m).`] }[mv];
          return { r: { f: f + ' N ↑', s: !on || !LAB.MOVES[mv].w ? '0 m' : d + ' m ' + { lift: '↑', lower: '↓', carry: '→' }[mv], w: LAB.sJ(s.w), g: LAB.sJ(-s.w) }, table: { head: ['Motion', 'Force and displacement', { t: 'W (J)', c: 'net' }], rows: Object.keys(LAB.MOVES).map(k => [LAB.MOVES[k].n, got[k] === undefined ? '–' : WHY[k], got[k] === undefined ? '–' : LAB.sJ(got[k]).replace(' J', '')]) }, verdict: v };
        },
        labels: s.moveLabels
      }); LAB.timed(s, () => { if (s.done && s.P.mv) got[s.P.mv] = LAB.MOVES[s.P.mv].sg * s.P.n * LAB.G * s.P.d; }); return s;
    }
  });
})();

/* ===== tabs/4-force at an angle ===== */
/* A carriage tows the cart. It keeps pace, so the cord keeps its angle. Only the part of the pull along the track does work. */
(function () {
  const LAB = window.LAB, K = LAB.kit, F = LAB.fmt, C = LAB.C, X0 = -.47, S = .5, T0 = .5, M = 1, L = .26, kF = .02, HX = .0905, HY = LAB.RAIL + .033; let log = [];
  const along = (f, a) => a === 90 ? 0 : f * Math.cos(a * Math.PI / 180);
  LAB.tabs.push({
    nav: 'Pull at an angle', title: 'Only the part along the motion counts', startLabel: 'Pull the cart', table: true, tableTitle: 'Your trials', hold: 3,
    explain: 'Think of pulling a suitcase by its strap. The pull points up at an angle, but the suitcase moves along the ground. Only the part of the pull along the motion does work.',
    params: [{ key: 'a', type: 'range', label: 'Angle of the cord', min: 0, max: 90, step: 10, fmt: v => v + '°', def: 30, physical: true }, { key: 'F', type: 'range', label: 'Pull along the cord', min: 1, max: 6, step: 1, dec: 1, unit: 'N', def: 4, physical: true }],
    reads: [{ k: 'f', label: 'Pull along the cord', c: 'amber' }, { k: 'p', label: 'Part along the motion', c: 'net' }, { k: 's', label: 'Displacement', c: 'cyan' }, { k: 'w', label: 'Work done by the pull', c: 'net' }],
    steps: ['Set the angle to 0° and pull the cart. All of the pull acts along the track.', 'Raise the angle to 40° with the same pull. Compare the work.', 'Try 60° and 80°. The gold arrow gets shorter.', 'Set 90°. Why is no work done now?'],
    remember: ['Work = part of the force along the motion × displacement.', 'The larger the angle, the smaller this part and the less work is done.', 'At 90° the pull has no part along the motion, so the work is zero.'],
    auto: [{ set: { a: 0, F: 4 }, say: 'Pull along the track: the whole force does work.' }, { set: { a: 40, F: 4 }, say: 'Same pull at 40°: less of it acts along the motion.' }, { set: { a: 60, F: 4 }, say: 'At 60° half of the pull acts along the motion: half the work.' }, { set: { a: 90, F: 4 }, say: 'Straight up: no part along the track, no work.' }],
    note: 'Simplified: steady pull, light cord, no friction. The carriage keeps pace, so the angle stays the same.',
    build() {
      const s = LAB.bench(), ga = LAB.gantry(s, 'mast'); s.track(); s.add('runway', 'stop', X0 + S + .101, LAB.RAIL, 0); const ca = LAB.cart(s), st = LAB.stack(ca, 1, 0, .0264), mon = s.monitor(.45, -.24, -.08), ar = LAB.area(s.root), A = LAB.vecs(s.root); st(1); const up = K.vec(0x9fb4c4, .003); s.root.add(up);
      const arc = K.mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75, side: THREE.DoubleSide, depthWrite: false }), null, null, false); arc.receiveShadow = false; s.root.add(arc); let ak = null;
      Object.assign(s, {
        cam: { target: [0, .27, 0], dir: [-.06, .20, 1], w: 1.30, h: .70, wNarrow: 1.24, far: 3.7, floor: .05 }, clear() { log = []; }, manual() { log = []; s.reset(); },
        reset() { s.p = along(s.P.F, s.P.a); s.tmax = T0 + (s.p > .01 ? Math.sqrt(2 * S * M / s.p) : 2.5); s.restart(); },
        sync() {
          const u = Math.max(0, s.t - T0), f = s.P.F, th = s.P.a * Math.PI / 180, d = s.d = s.p > .01 ? s.done ? S : Math.min(S, s.p / M * u * u / 2) : 0, x = X0 + d, hx = s.hx = x + HX, go = s.go = s.t > T0 && !s.done; s.w = s.p * LAB.cm(d); ca.set(x); ga.set(hx, HY, th, L, go ? f : 0); A.off(); up.visible = false;
          const k = .034; if (go || !s.t) { A.F.put([hx, HY, .018], [Math.cos(th), Math.sin(th), 0], f * k); A.A.put([hx, HY, .021], [1, 0, 0], s.p * k); if (s.P.a) up.put([hx + s.p * k, HY, .018], [0, 1, 0], f * Math.sin(th) * k); } if (d > .01) A.V.put([X0, LAB.RAIL - .004, .082], [1, 0, 0], d); ar.set(X0, LAB.RAIL, -.072, d, s.p * kF, d * 10, s.p);
          if (ak !== s.P.a) { ak = s.P.a; arc.geometry.dispose(); arc.geometry = new THREE.RingGeometry(.0315, .0335, 32, 1, 0, Math.max(th, .001)); } arc.position.set(hx, HY, .024); arc.visible = s.P.a > 0 && (go || !s.t);
          mon.set([f, s.P.a, d.toFixed(3)].join(), (g, w, h) => { const x = 110, y = h - 150, q = 82; LAB.txt(g, 'Pull and its two parts', x - 40, 56, 40, C.T, 700, 'left'); LAB.arrow(g, x, y, f * Math.cos(th) * q, -f * Math.sin(th) * q * .85, C.F); if (s.p > .05) { LAB.arrow(g, x, y + 16, s.p * q, 0, C.A); } if (s.P.a) { g.setLineDash([12, 10]); g.strokeStyle = '#9fb4c4'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + s.p * q, y); g.lineTo(x + s.p * q, y - f * Math.sin(th) * q * .85); g.stroke(); g.setLineDash([]); } LAB.txt(g, `${F(s.p, 2)} N along the motion`, x - 40, h - 62, 40, C.A, 700, 'left'); const c = w * .80; LAB.big(g, c, 90, 'PART ALONG', F(s.p, 2) + ' N', C.A); LAB.big(g, c, 262, 'DISPLACEMENT', F(d, 2) + ' m', C.V); LAB.big(g, c, 434, 'WORK', LAB.J(s.w), C.W); });
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.t - T0) + ' s',
        read() { const p = F(s.p, 2), a = s.P.a; return { r: { f: F(s.P.F, 1) + ' N', p: p + ' N', s: F(s.d, 2) + ' m', w: LAB.J(s.w) }, table: { head: ['Angle', 'Pull (N)', { t: 'Part along (N)', c: 'net' }, { t: 'W (J)', c: 'net' }], rows: log.length ? log.map(r => [r[0] + '°', F(r[1], 1), F(along(r[1], r[0]), 2), F(along(r[1], r[0]) * S, 2)]) : [['–', '–', '–', '–']] }, verdict: a === 90 ? ['equation', 'No work is done', 'The pull points straight up. It has no part along the track, so the cart does not move.'] : !s.t ? ['equation', `${p} N of the ${F(s.P.F, 1)} N act along the track`, a ? 'The other part only pulls the cart upward. It does no work.' : 'The pull points exactly along the track.'] : [s.done ? 'equation rest' : 'equation', `${p} N × ${F(s.d, 2)} m = ${LAB.J(s.w)}`, a ? 'Only the part along the motion is used. The upward part does no work.' : 'At 0° the whole pull does work.'] }; },
        labels: [{ cls: 'amber', pr: 7, text: () => A.F.visible ? `Pull ${F(s.P.F, 1)} N` : '', at: v => { const t = s.P.a * Math.PI / 180, r = s.P.F * .034; v.set(s.hx + r * Math.cos(t), HY + r * Math.sin(t), .018); }, lift: 10 }, { cls: 'gold', pr: 6, text: () => A.A.visible && s.P.a ? `Along the motion ${F(s.p, 2)} N` : '', at: v => v.set(s.hx + s.p * .034, HY, .02), lift: -44 }, { pr: 5, text: () => arc.visible ? s.P.a + '°' : '', at: v => v.set(s.hx - .02, HY + .02, .02), lift: 16 }, { cls: 'cyan', pr: 4, text: () => s.d > .08 ? `Displacement ${F(s.d, 2)} m` : '', at: v => v.set(X0 + s.d / 2, LAB.RAIL - .01, .082), lift: -34 }, { cls: 'teal', pr: 3, text: () => s.d > .12 ? `Work ${LAB.J(s.w)}` : '', at: v => v.set(X0 + s.d * .25, LAB.RAIL + s.p * kF, -.072), lift: 14 }, { pr: 2, text: () => s.t ? '' : 'Cart 1.0 kg', at: v => v.set(X0 - .03, LAB.RAIL + .05, 0) }]
      }); LAB.timed(s, () => { if (s.done && LAB.app.mode === 'manual' && !log.some(r => r[0] === s.P.a && r[1] === s.P.F)) { log.push([s.P.a, s.P.F]); if (log.length > 6) log.shift(); } }); return s;
    }
  });
})();

/* ===== tabs/5-real car ===== */
/* A full-size car on an indoor test track. The view travels beside the car, so the building moves past. */
(function () {
  const LAB = window.LAB, K = LAB.kit, E = LAB.engine, T = THREE, F = LAB.fmt, C = LAB.C, R = 500, BR = 7500, MASS = 1500, WR = .3838, L = 8, END = 100;
  const PROG = { go: [[3.4, 1], [1.2, 0], [9, -1]], soft: [[3.6, 1], [9, -1]] }, k0 = v => F(Math.round(v), 0).replace(/(\d)(\d{3})$/, '$1 $2'), kJ = v => (v > 5 ? '+' : '') + F(v / 1000, 1) + ' kJ';
  LAB.tabs.push({
    nav: 'Real car', title: 'Several forces, each with its own work', needs: 'hall', hold: 3,
    explain: 'Many forces act on a moving car. Each one does its own work: positive, negative or zero. Drive the car and follow the work of every force.',
    params: [{ key: 'ped', type: 'choice', label: 'Pedal', def: 0, options: [{ v: 1, label: 'Drive' }, { v: 0, label: 'Coast' }, { v: -1, label: 'Brake' }] }, { key: 'F', type: 'range', label: 'Driving force', min: 1000, max: 6000, step: 500, fmt: v => k0(v) + ' N', def: 5000 }, { key: 'vf', type: 'choice', label: 'Show the forces', def: 0, options: [{ v: 0, label: 'Along the road' }, { v: 1, label: 'Up and down' }] }],
    reads: [{ k: 'd', label: 'Work by the driving force', c: 'net' }, { k: 'r', label: 'Work by resistance' }, { k: 'b', label: 'Work by the brakes' }, { k: 'g', label: 'Work by weight and road support' }, { k: 's', label: 'Displacement', c: 'cyan' }, { k: 'v', label: 'Velocity' }],
    steps: ['Choose Drive. Which force does positive work?', 'Choose Coast. Which reading still changes?', 'Choose Brake. What is the sign of the work done by the brakes?', 'Choose Up and down. Why do these two forces do no work?'],
    remember: ['A force along the motion does positive work.', 'Friction, air resistance and brakes act against the motion, so they do negative work.', 'The weight and the support of a level road are at right angles to the motion, so they do no work.'],
    auto: [{ set: { prog: 'go', F: 5000, vf: 0 }, say: 'Drive, coast, then brake.' }, { set: { prog: 'soft', F: 5000, vf: 1 }, say: 'Weight and road support are at right angles to the motion: zero work.' }, { set: { prog: 'soft', F: 3000, vf: 0 }, say: 'A smaller driving force does less work on the car.' }],
    note: 'Simplified: steady 500 N resistance and 7 500 N brakes. 1 kJ = 1 000 J. The view moves beside the car.',
    build() {
      const A0 = window.LAB_ASSETS.hall, { scene, root } = E.stage('envh', 9, .55), s = { scene, root, hide: [], t: 0, done: false }, hall = new T.Group(); root.add(hall); scene.fog = new T.Fog(0x0d1114, 34, 78);
      const lm = { lm: K.tex('lm_hall', true), lmi: A0.max.hall, cast: false }, board = K.screen(1024, 512, 1.5), bg = new T.PlaneGeometry(3.5, 1.75), bf = new T.BoxGeometry(3.7, 1.95, .12), fm = new T.MeshStandardMaterial({ color: 0x1b1e21, roughness: .5, metalness: .6 });
      for (let i = -6; i <= 6; i++) { const b = K.part(A0.geo.hall, 'hall', 'hall', lm); b.add(K.mesh(bf, fm, [1.1, 2.2, -6.42], null, false), K.mesh(bg, board, [1.1, 2.2, -6.34], null, false)); b.position.x = i * L; hall.add(b); }
      // painted distances every 5 m
      const marks = []; for (let i = 0; i < 9; i++) { const m = K.mesh(new T.PlaneGeometry(1.5, .75).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ transparent: true, roughness: .7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), [0, .004, 1.95], null, false), ln = K.mesh(new T.PlaneGeometry(.12, 4.7).rotateX(-Math.PI / 2), K.once('mline', () => new T.MeshStandardMaterial({ color: 0xb9b9b0, roughness: .7, polygonOffset: true, polygonOffsetFactor: -1 })), [0, .003, 0], null, false); root.add(m, ln); marks.push({ m, ln, n: null }); }
      const num = n => K.once('mk' + n, () => K.canvasTex(256, 128, (g, w, h) => LAB.txt(g, n + ' m', w / 2, h / 2 + 4, 84, '#d6d6cc', 750)));
      const P = part => K.part(A0.geo.car, part, 'car'), car = new T.Group(), body = P('body'), wh = ['fl', 'fr', 'rl', 'rr'].map(n => { const g = P(n); g.position.set(...A0.geo.car.info[n]); car.add(g); return g; }); car.add(body); root.add(car); const bl = []; body.traverse(o => { if (o.name === 'brakelight') { o.material = o.material.clone(); bl.push(o.material); } }); const cs = K.contact('car', 6.4, 3.6, [0, 0], .006); root.add(cs);
      const A = LAB.vecs(root, .034), J = { p: 0, w: 0 };
      Object.assign(s, {
        cam: { target: [.25, .95, 0], dir: [.36, .13, 1], w: 7.0, h: 3.3, wNarrow: 6.0, fovNarrow: 54, max: 1.25, min: .42, far: 10.5, view: 90, floor: .3, maxPolar: 1.53, pan: 1.6, box: [-9, 9, .25, 4.7, -2.9, 8.0] }, exposure: 1.7,
        force() { const p = s.P.ped; if (p > 0) return { d: s.P.F, r: R, b: 0 }; if (s.v <= 0) return { d: 0, r: 0, b: 0 }; return { d: 0, r: R, b: p < 0 ? BR : 0 }; },
        reset() { s.prog = LAB.app.mode === 'auto' && PROG[s.P.prog] || null; s.t = s.x = s.v = s.wd = s.wr = s.wb = 0; s.done = s.end = false; J.p = J.w = 0; if (s.prog) s.P.ped = 1; }, manual() { s.P.prog = null; s.P.ped = 0; s.reset(); }, onParam(q) { if (s.done && q !== 'vf') s.reset(); if (q === 'ped' && s.P.ped > 0) LAB.app.playing = true; },
        step(dt) {
          let h = dt; while (h > 1e-9 && !s.done) {
            const e = Math.min(h, 1 / 240); h -= e; if (s.prog) s.P.ped = LAB.script(s.prog, s.t); const f = s.force(), a = (f.d - f.r - f.b) / MASS; let v = s.v + a * e, dx; if (v < 0) { dx = a ? -s.v * s.v / 2 / a : 0; v = 0; } else dx = (s.v + v) / 2 * e; if (s.x + dx > END) dx = END - s.x; s.x += dx; s.v = v; s.wd += f.d * dx; s.wr -= f.r * dx; s.wb -= f.b * dx; if (v || s.P.ped > 0) s.t += e;
            J.w += ((-a * .0052 - J.p) * 130 - J.w * 13) * e; J.p += J.w * e; // the body leans back or forward on its springs
            if (s.x >= END) s.end = s.done = true; if (s.prog && s.P.ped < 0 && !s.v) s.done = true;
          }
        },
        sync() {
          const f = s.f = s.force(), u = s.x; hall.position.x = -(u % L); const n0 = Math.round(u / 5); marks.forEach((q, i) => { const n = (n0 + i - 4) * 5, x = n - u, show = n >= 0 && n <= END; q.m.visible = q.ln.visible = show; q.m.position.x = x + .85; q.ln.position.x = x; if (show && q.n !== n) { q.n = n; q.m.material.map = num(n); q.m.material.needsUpdate = true; } });
          wh.forEach(w => { w.rotation.z = -u / WR; }); body.rotation.z = -J.p; bl.forEach(m => { m.emissiveIntensity = s.P.ped < 0 ? 4 : .25; });
          A.off(); const z = 1.36; if (s.P.vf) { A.F.put([.05, 1.22, 0], [0, 1, 0], .85); A.R.put([.05, .85, z], [0, -1, 0], .85); } else if (!s.end) { if (f.d) A.F.put([.9, .62, z], [1, 0, 0], .25 + f.d / 3400); if (f.r) A.R.put([f.b ? .3 : -.9, .62, z], [-1, 0, 0], .16 + (f.r + f.b) / 3400); } if (s.v > .15) A.V.put([-.6, .22, z], [1, 0, 0], .3 + Math.min(1.5, s.v * .1));
          board.set([s.wd, s.wr, s.wb].map(v => F(v / 1000, 1)).join() + F(s.x, 0), (g, w) => { LAB.txt(g, 'WORK DONE ON THE CAR', 40, 50, 42, C.T, 750, 'left'); LAB.txt(g, F(s.x, 0) + ' m', w - 40, 50, 50, C.V, 800, 'right'); const X = 520, sc = 250 / Math.max(100000, Math.ceil(s.wd / 200000) * 200000); g.fillStyle = 'rgba(190,210,220,.6)'; g.fillRect(X - 1, 92, 3, 400); [['Driving', s.wd, '#7fe0a0'], ['Resistance', s.wr, C.F], ['Brakes', s.wb, C.F], ['Weight, support', 0, C.M]].forEach(([n, v, c], i) => { const y = 138 + i * 102; LAB.txt(g, n, 40, y, 38, C.M, 650, 'left'); g.fillStyle = c; const b = Math.abs(v) * sc; g.fillRect(v < 0 ? X - b : X, y - 20, b, 40); LAB.txt(g, kJ(v), w - 30, y, 42, c, 800, 'right'); }); });
        },
        clock: () => !s.t ? 'ready' : s.done ? 'finished' : 't = ' + F(s.t) + ' s',
        read() {
          let v; const m = F(s.x, 1) + ' m'; if (s.end) v = ['equation', `The car reached the ${END} m mark`, 'Press Run again or change the driving force.']; else if (!s.t) v = ['equation', 'At rest: no work yet', 'Choose Drive to start the car.']; else if (s.P.vf && s.v) v = ['equation', 'Weight and road support: 0 J', 'They act up and down while the car moves along the road. The angle is 90°, so they do no work.']; else if (s.P.ped > 0) v = ['equation rest', `Driving force: ${kJ(s.wd)}`, `It acts along the motion, so its work is positive. Resistance does ${kJ(s.wr)}.`]; else if (!s.v) v = ['equation', 'The car has stopped', 'No displacement now, so no force does work any more.']; else v = ['equation', s.P.ped < 0 ? `Brakes: ${kJ(s.wb)}` : 'Coasting: only resistance does work', s.P.ped < 0 ? 'The brakes act against the motion, so their work is negative.' : 'The driving force is 0 N, so its work stops growing.'];
          return { r: { d: kJ(s.wd), r: kJ(s.wr), b: kJ(s.wb), g: '0.0 kJ', s: m, v: LAB.lr(s.v, 1, 'm/s') }, verdict: v };
        },
        labels: [{ cls: 'amber', pr: 7, text: () => A.F.visible ? s.P.vf ? `Road support ${k0(MASS * LAB.G)} N` : `Driving force ${k0(s.f.d)} N` : '', at: v => s.P.vf ? v.set(.05, 2.07, 0) : v.set(1.2 + s.f.d / 5000, .68, 1.36), lift: 14 }, { cls: 'amber', pr: 6, text: () => A.R.visible ? s.P.vf ? `Weight ${k0(MASS * LAB.G)} N` : s.f.b ? `Brakes ${k0(BR)} N + resistance ${R} N` : `Resistance ${R} N` : '', at: v => s.P.vf ? v.set(.3, .5, 1.36) : v.set(-1.0, .68, 1.36), lift: 14 }, { cls: 'cyan', pr: 4, text: () => A.V.visible ? 'Direction of motion' : '', at: v => v.set(-.2, .2, 1.36), lift: -36 }, { pr: 3, text: () => s.t || s.P.vf ? '' : `Car ${k0(MASS)} kg`, at: v => v.set(0, 1.25, 0), lift: 16 }]
      }); return s;
    }
  });
})();

/* ===== tabs/6-challenge ===== */
/* Five missions with the hoist. */
(function () {
  const LAB = window.LAB, F = LAB.fmt, C = LAB.C, T0 = .5, got = new Set();
  const MIS = {
    1: { n: 'Choose the height', q: 'The load has a mass of 2 kg. Lift it so that the hoist does 7.84 J of work.', w: 7.84, fix: { mv: 'lift', n: 2 }, use: ['d'], eff: 's = W ÷ F = 7.84 J ÷ 19.6 N = 0.4 m.' }, 2: { n: 'Choose the load', q: 'Lift a load through 0.3 m so that the hoist does 8.82 J of work.', w: 8.82, fix: { mv: 'lift', d: .3 }, use: ['n'], eff: 'F = W ÷ s = 8.82 J ÷ 0.3 m = 29.4 N. This is the weight of 3 kg.' },
    3: { n: 'Move it without work', q: 'Move the load to a new place so that the cable does zero work.', w: 0, fix: { n: 2 }, use: ['mv', 'd'], eff: 'The pull is at right angles to the displacement, so W = 0.' }, 4: { n: 'Negative work', q: 'The load has a mass of 2 kg. Make the work done by the cable −5.88 J.', w: -5.88, fix: { n: 2 }, use: ['mv', 'd'], eff: 'Lower 19.6 N through 0.3 m: the work is −5.88 J.' },
    5: { n: 'Mystery case', q: 'Lift the sealed case. From the work and the height, find the lifting force.', fix: { mv: 'lift', n: 0 }, use: ['d', 'ans', 'chk'], M: 1.5 }
  };
  LAB.tabs.push({
    nav: 'Challenge', title: 'Use W = F × s', startLabel: 'Start the hoist', pips: 5, hold: 3.2, explain: 'Work out the answer first. Then test it with the hoist. The weight of 1 kg is 9.8 N.',
    params: [{ key: 'm', type: 'choice', label: 'Mission', def: 1, physical: true, options: [1, 2, 3, 4, 5].map(v => ({ v, label: String(v) })) }, { key: 'mv', type: 'choice', label: 'Motion of the load', def: 'lift', physical: true, show: s => s.M().use.includes('mv'), options: Object.entries(LAB.MOVES).map(([v, o]) => ({ v, label: o.n })) }, { key: 'n', type: 'range', label: 'Mass of the load', min: 1, max: 5, step: 1, fmt: v => v + ' kg', def: 2, physical: true, show: s => s.M().use.includes('n') }, { key: 'd', type: 'range', label: 'Distance to move', min: .1, max: .4, step: .1, dec: 1, unit: 'm', def: .2, physical: true, show: s => s.M().use.includes('d') }, { key: 'ans', type: 'range', label: 'Your answer: force', min: 5, max: 25, step: .1, dec: 1, unit: 'N', def: 10, show: s => !!s.M().M }, { key: 'chk', type: 'pad', label: 'Check', show: s => !!s.M().M, options: [{ v: 'check', label: 'Check my answer' }] }, { key: 'go', type: 'pad', label: 'Continue', options: [{ v: 'next', label: 'Next mission' }] }],
    reads: [{ k: 'f', label: 'Pull of the cable F', c: 'amber' }, { k: 's', label: 'Displacement s', c: 'cyan' }, { k: 'w', label: 'Work done by the cable', c: 'net' }, { k: 't', label: 'Target' }],
    steps: ['Read the mission.', 'Choose the right form: W = F × s, F = W ÷ s or s = W ÷ F.', 'Set your values and start the hoist.', 'For the mystery case, read W and s, then set and check the force.'],
    remember: ['W = F × s', 'F = W ÷ s and s = W ÷ F', 'Check the directions first: they decide between positive, negative and zero work.'],
    auto: [{ set: { m: 1, d: .2 }, say: '0.2 m is not enough for 7.84 J.' }, { set: { m: 1, d: .4 }, say: 's = 7.84 J ÷ 19.6 N = 0.4 m.' }, { set: { m: 3, mv: 'carry', d: .4 }, say: 'Carry sideways: the load moves, but the work is zero.' }, { set: { m: 5, d: .4 }, say: 'What is the lifting force on the sealed case?' }],
    note: 'Simplified: slow, steady motion, so the pull equals the weight. g = 9.8 m/s².',
    build() {
      const s = LAB.bench(); s.M = () => MIS[s.P.m]; const val = (k) => { const x = s.M().fix; return x[k] === undefined ? s.P[k] : x[k]; }; LAB.mover(s); const mon = s.monitor(.42, -.15, -.12), known = () => !s.M().M || s.res === true; s.hideW = true; s.secret = () => !known(); const L = s.moveLabels; L[0].text = () => known() ? `Cable pulls ${F(s.f, 1)} N` : 'Force = ?';
      Object.assign(s, {
        passed: () => got, cam: { target: [.03, .455, 0], dir: [-.10, .15, 1], w: 1.30, h: .99, wNarrow: 1.12, far: 3.7, floor: .05 }, q: () => { const n = val('n'); return { mv: val('mv'), d: val('d'), n, m: n || s.M().M }; },
        reset() { s.res = null; s.plan(); }, fresh() { Object.assign(s.P, { mv: 'lift', n: 5, d: .1, ans: 10 }); s.reset(); }, manual() { s.fresh(); }, onParam(k) { if (k === 'm') s.fresh(); if (k === 'ans') s.res = null; },
        action(k, v) { if (v === 'next') { s.P.m = s.P.m % 5 + 1; s.fresh(); return 'stop'; } if (!s.done) { s.res = 'run'; return; } s.res = Math.abs(s.P.ans - s.f) < .051; if (s.res) got.add(s.P.m); },
        sync() {
          s.move(); const m = s.M(); if (!known()) { s.A.F.visible = s.t === 0 || s.t > T0; }
          mon.set([s.P.m, s.f, s.d.toFixed(3), s.res, s.t > 0, known()].join(), (g, w, h) => { LAB.txt(g, `Mission ${s.P.m}: ${m.n}`, w / 2, 62, 52, C.T, 750); LAB.big(g, w * .25, 190, m.M ? 'FIND' : 'TARGET WORK', m.M ? 'F = ?' : LAB.sJ(m.w), C.A); LAB.big(g, w * .75, 190, 'WORK DONE', s.t ? LAB.sJ(s.w) : '– –', C.W); LAB.big(g, w * .25, 400, 'PULL', known() ? F(s.f, 1) + ' N' : '? N', C.F); LAB.big(g, w * .75, 400, 'DISPLACEMENT', F(s.d, 2) + ' m', C.V); if (s.res === true) LAB.txt(g, 'CORRECT', w / 2, 610, 60, '#7fe0a0', 800); });
        },
        clock: () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.t - T0) + ' s',
        read() {
          const m = s.M(), q = s.q(); let v = ['equation', `Mission ${s.P.m}: ${m.n}`, m.q];
          if (s.res === true) v = ['equation rest', `Mission ${s.P.m} complete`, m.eff || `F = W ÷ s = ${LAB.J(s.w)} ÷ ${F(s.d, 1)} m = ${F(s.f, 1)} N.`]; else if (s.res === 'run') v = ['equation', 'Lift the case first', 'You need the work and the height to find the force.'];
          else if (s.res === false) v = ['equation', 'Not yet', m.M ? 'Divide the work by the height: F = W ÷ s.' : s.P.m === 3 ? (q.mv === 'hold' ? 'The work is zero, but the load did not move to a new place.' : `The work was ${LAB.sJ(s.w)}. Which direction is at right angles to the pull?`) : s.P.m === 4 && q.mv !== 'lower' ? 'For negative work the load must move against the pull.' : `The work was ${LAB.sJ(s.w)}. The target is ${LAB.sJ(m.w)}. Use ${Math.abs(s.w) > Math.abs(m.w) ? 'less' : 'more'} ${m.use[0] === 'n' ? 'mass' : 'distance'}.`]; else if (s.done && m.M) v = ['equation', `W = ${LAB.J(s.w)}, s = ${F(s.d, 1)} m`, 'Set your answer for the force, then check it.'];
          return { r: { f: known() ? F(s.f, 1) + ' N ↑' : 'unknown', s: F(s.d, 2) + ' m', w: LAB.sJ(s.w), t: m.M ? 'find F' : LAB.sJ(m.w) }, verdict: v };
        },
        labels: L
      }); LAB.timed(s, () => { const m = s.M(); if (s.done && !m.M) { s.res = Math.abs(s.w0() - m.w) < .01 && (s.P.m !== 3 || s.q().mv === 'carry'); if (s.res && LAB.app.mode === 'manual') got.add(s.P.m); } }); s.w0 = () => { const q = s.q(); return LAB.MOVES[q.mv].sg * q.m * LAB.G * q.d; }; return s;
    }
  });
})();
/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['work', 'lifting', 'signs', 'angle', 'car', 'challenge'];
  const A = LAB.app = { i: -1, tab: null, sim: null, mode: 'auto', playing: false, sc: 0, hold: 0, cache: [] };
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
    if (i === A.i) return; if (LAB.tabs[i].needs === 'hall' && !LAB.hallReady) { A.want = i; $('msg').hidden = false; $('msg').textContent = 'Loading the test track…'; loadHall().then(() => { $('msg').hidden = true; if (A.want === i) A.select(i); }, () => { $('msg').textContent = 'The test track could not be loaded. Keep the assets folder next to index.html.'; }); return; }
    A.want = i; $('msg').hidden = true; A.i = i; A.tab = LAB.tabs[i];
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

  /* The test track and the car are read only when they are needed. */
  let hall = null; const loadHall = () => hall || (hall = new Promise((ok, no) => { const s = el('script'); s.src = 'assets/test-hall.js'; s.onload = () => K.loadImages(window.LAB_ASSETS.hall.img).then(() => { LAB.hallReady = true; ok(); }, no); s.onerror = () => { hall = null; no(); }; document.body.append(s); }));

  /* ---------- start ---------- */
  async function start() {
    [...$('tabs').children].forEach((b, i) => b.addEventListener('click', () => A.select(i)));
    $('tabs').addEventListener('keydown', e => { const n = LAB.tabs.length, d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; let i = d ? (A.i + d + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1; if (i < 0) return; e.preventDefault(); A.select(i); $('tabs').children[i].focus(); });
    try { E.init($('gl'), $('stage'), $('labels')); } catch (err) { console.warn(err); const m = $('msg'); m.hidden = false; m.textContent = 'This lab needs WebGL to draw in 3D. Turn on hardware acceleration in your browser settings, or open the lab in a recent version of Chrome, Edge, Firefox or Safari.'; return; }
    const m = $('msg'); m.hidden = false; m.textContent = 'Setting up the laboratory…';
    try { const Q = window.LAB_ASSETS, x = {}; for (const [k, t] of Object.entries(Q.equip.tex)) { x['b_' + k] = t.b; if (t.m) x['m_' + k] = t.m; } await Promise.all([K.loadImages(Q.equip.img), K.loadImages(Q.room.img), K.loadImages(x)]); LAB.makePrints(); } catch (err) { console.warn(err); m.textContent = 'The laboratory could not be loaded. Keep the assets folder next to index.html.'; return; }
    m.hidden = true;
    $('zin').onclick = () => E.zoom(.8); $('zout').onclick = () => E.zoom(1.25); $('home').onclick = () => E.home();
    $('gl').addEventListener('keydown', e => { const f = { ArrowLeft: () => E.orbit(-.12, 0), ArrowRight: () => E.orbit(.12, 0), ArrowUp: () => E.orbit(0, -.08), ArrowDown: () => E.orbit(0, .08), '+': () => E.zoom(.8), '=': () => E.zoom(.8), '-': () => E.zoom(1.25), '0': () => E.home(), ' ': A.play }[e.key]; if (f) { e.preventDefault(); f(); } });
    new IntersectionObserver(x => { visible = x[x.length - 1].isIntersecting; E.dirty = true; }).observe($('stage'));
    document.addEventListener('visibilitychange', () => { E.dirty = true; });
    A.select(0); A.ready = true; requestAnimationFrame(frame); setTimeout(() => loadHall().catch(() => { }), 2500);
  }
  start();
})();

