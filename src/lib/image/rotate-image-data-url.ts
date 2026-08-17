export async function rotateImageDataUrl(
  dataUrl: string,
  clockwiseDegrees: 90 | 180 | 270 = 90
): Promise<string> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image for rotation"));
    img.src = dataUrl;
  });

  const canvas = document.createElement("canvas");
  const swapsDimensions = clockwiseDegrees === 90 || clockwiseDegrees === 270;
  canvas.width = swapsDimensions ? image.naturalHeight : image.naturalWidth;
  canvas.height = swapsDimensions ? image.naturalWidth : image.naturalHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context is unavailable");

  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((clockwiseDegrees * Math.PI) / 180);
  ctx.drawImage(
    image,
    -image.naturalWidth / 2,
    -image.naturalHeight / 2,
    image.naturalWidth,
    image.naturalHeight
  );

  return canvas.toDataURL("image/png");
}
