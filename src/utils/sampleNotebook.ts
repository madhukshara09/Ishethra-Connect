export interface PreparedScanImage {
  dataUrl: string;
  base64: string;
  mimeType: string;
  label: string;
}

/**
 * Generates a realistic lined school notebook photo on an offscreen HTML5 <canvas>
 * featuring a Grade 7 ICSE linear equation with a deliberate Step 2 sign error
 * (-12 + 2 written as -14 instead of -10) so reviewers can test Gemini Vision in 1 tap.
 */
export function generateSampleHandwrittenMathNote(
  studentName = 'Aarav K.'
): PreparedScanImage {
  const width = 840;
  const height = 560;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  // Warm ivory notebook paper background with subtle shadow vignette
  const paperGrad = ctx.createLinearGradient(0, 0, width, height);
  paperGrad.addColorStop(0, '#FDFBF4');
  paperGrad.addColorStop(0.5, '#FBF7EC');
  paperGrad.addColorStop(1, '#F3ECDC');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle paper texture specks
  ctx.fillStyle = 'rgba(120, 100, 75, 0.03)';
  for (let i = 0; i < 450; i++) {
    const px = (i * 197) % width;
    const py = (i * 313) % height;
    ctx.fillRect(px, py, 2, 2);
  }

  // Horizontal notebook ruled lines
  ctx.strokeStyle = 'rgba(72, 130, 198, 0.28)';
  ctx.lineWidth = 1.4;
  for (let y = 78; y < height - 24; y += 44) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Double red margin line on left
  ctx.strokeStyle = 'rgba(214, 78, 78, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(92, 0);
  ctx.lineTo(92, height);
  ctx.moveTo(98, 0);
  ctx.lineTo(98, height);
  ctx.stroke();

  // Notebook binder punch holes
  ctx.fillStyle = '#E2DACB';
  [120, 280, 440].forEach((hy) => {
    ctx.beginPath();
    ctx.arc(42, hy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(28, 25, 23, 0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  // Helper to draw slightly natural tilted blue-ink handwriting
  const drawHandLine = (
    text: string,
    x: number,
    y: number,
    options?: {
      size?: number;
      color?: string;
      tilt?: number;
      bold?: boolean;
      underline?: boolean;
    }
  ) => {
    const size = options?.size ?? 30;
    const color = options?.color ?? '#1D3E8A';
    const tilt = options?.tilt ?? -0.012;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.font = `${options?.bold ? '600' : '500'} italic ${size}px "Segoe Print", "Bradley Hand", "Comic Sans MS", "Chalkboard SE", cursive`;
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);

    if (options?.underline) {
      const w = ctx.measureText(text).width;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.quadraticCurveTo(w * 0.5, 9, w, 5);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Top header line (date & student name)
  drawHandLine(`ICSE Math HW - Linear Equations`, 118, 66, {
    size: 24,
    color: '#2A437A',
    tilt: -0.008,
    bold: true,
    underline: true,
  });
  drawHandLine(`${studentName} · Gr 7`, 590, 66, {
    size: 21,
    color: '#3B5284',
    tilt: 0.006,
  });

  // Question
  drawHandLine('Q1. Solve for x:', 118, 122, {
    size: 27,
    color: '#192F66',
    bold: true,
    tilt: -0.01,
  });
  drawHandLine('3(x - 4) + 2 = 17', 355, 122, {
    size: 31,
    color: '#152C63',
    bold: true,
    tilt: -0.006,
  });

  // Step 1 (Correct distribution)
  drawHandLine('Step 1:', 122, 194, { size: 25, color: '#27498F', bold: true, tilt: -0.012 });
  drawHandLine('3x - 12 + 2 = 17', 238, 194, { size: 31, color: '#1B3E8C', tilt: -0.014 });

  // Step 2 (Deliberate sign mistake: -12 + 2 computed as -14 instead of -10)
  drawHandLine('Step 2:', 122, 266, { size: 25, color: '#27498F', bold: true, tilt: -0.009 });
  drawHandLine('3x - 14 = 17', 238, 266, { size: 31, color: '#1B3E8C', tilt: -0.01 });

  // Step 3 (Follow-through from step 2)
  drawHandLine('Step 3:', 122, 338, { size: 25, color: '#27498F', bold: true, tilt: -0.014 });
  drawHandLine('3x = 17 + 14  =>  3x = 31', 238, 338, {
    size: 30,
    color: '#1B3E8C',
    tilt: -0.011,
  });

  // Step 4 (Boxed final answer)
  drawHandLine('Step 4:', 122, 412, { size: 25, color: '#27498F', bold: true, tilt: -0.008 });
  drawHandLine('x = 31 / 3 = 10.33', 238, 412, {
    size: 31,
    color: '#1B3E8C',
    bold: true,
    tilt: -0.01,
  });

  // Hand-drawn rough rectangle around final answer
  ctx.save();
  ctx.strokeStyle = 'rgba(27, 62, 140, 0.72)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(226, 376);
  ctx.lineTo(548, 373);
  ctx.lineTo(552, 428);
  ctx.lineTo(224, 431);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Small margin doodle checkmark / note
  drawHandLine('Ans?', 122, 488, { size: 22, color: '#475E91', tilt: -0.02 });

  const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
  const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');

  return {
    dataUrl,
    base64,
    mimeType: 'image/jpeg',
    label: 'Sample Handwritten Math Note (Linear Equation)',
  };
}

/**
 * Resizes any uploaded or camera-captured image File on an offscreen HTML5 <canvas>
 * to a maximum width of 1024px and exports as JPEG at 0.7 quality (image/jpeg),
 * cleanly stripping the data:image/jpeg;base64, prefix for fast Gemini Vision upload.
 */
export function compressImageFileToScan(file: File): Promise<PreparedScanImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const maxWidth = 1024;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image processing failed.'));
          return;
        }
        // Fill white backdrop before JPEG export so PNG transparency never turns black
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
        const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
        resolve({
          dataUrl,
          base64,
          mimeType: 'image/jpeg',
          label: file.name || 'Captured Notebook Photo',
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
