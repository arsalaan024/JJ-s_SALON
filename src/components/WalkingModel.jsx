import { useState, useEffect, useRef } from 'react';

const WalkingModel = () => {
  const [currentFrame, setCurrentFrame] = useState(1);
  const totalFrames = 15;
  const frameRate = 8; // Even slower for a more cinematic effect
  const frameInterval = 1000 / frameRate;
  
  const imagesRef = useRef([]);
  const requestRef = useRef();
  const lastUpdateRef = useRef(0);

  useEffect(() => {
    // Preload images
    const images = [];
    for (let i = 1; i <= totalFrames; i++) {
      const img = new Image();
      img.src = `/img/f${i}.png`;
      images.push(img);
    }
    imagesRef.current = images;

    const animate = (time) => {
      if (time - lastUpdateRef.current >= frameInterval) {
        setCurrentFrame((prev) => (prev % totalFrames) + 1);
        lastUpdateRef.current = time;
      }
      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, []);

  return (
    <div className="walking-model-container">
      <div className="walking-model-shadow"></div>
      <img
        src={`/img/f${currentFrame}.png`}
        alt="JJ's Salon Pune - Elegant model demonstrating beauty and style"
        className="walking-model-image"
        style={{
          transform: `translateX(${(currentFrame - 8) * 1.5}px)`,
          transition: 'transform 0.1s linear'
        }}
      />
    </div>
  );
};

export default WalkingModel;
