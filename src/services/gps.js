export function startWatchingPosition(onPosition, onError) {
  if (!navigator.geolocation) {
    console.warn('Geolocation not supported');
    return null;
  }
  const watchId = navigator.geolocation.watchPosition(
    (pos) => {
      onPosition({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        heading: pos.coords.heading,
      });
    },
    (err) => {
      console.warn('GPS error:', err.message);
      if (onError) onError(err);
    },
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
  );
  return watchId;
}

export function stopWatchingPosition(watchId) {
  if (watchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(watchId);
  }
}
