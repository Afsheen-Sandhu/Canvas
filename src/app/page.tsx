"use client";
import { useRef, useState, useEffect } from "react";

type Shape = {
  x: number;
  y: number;
  size: number;
  color: string;
  type: string;
};
type ShapeType = Shape["type"];

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [dragging, setDragging] = useState<number | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const prevSize = useRef({ width: 0, height: 0 });

  // 🎲 Random helpers
  function random(min: number, max: number) {
    return Math.random() * (max - min) + min;
  }

  function randomColor() {
    const colors = ["#2563eb", "#f97316", "#10b981", "#ef4444", "#a855f7"];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  function clamp(value: number, min: number, max: number) {
    return Math.max(min, Math.min(value, max));
  }

  const getRandomProps = (canvas: HTMLCanvasElement, type: ShapeType) => {
    const margin = 60; // margin so shapes spawn inside
    return {
      x: random(margin, canvas.width - margin),
      y: random(margin, canvas.height - margin),
      size: random(40, 100),
      color: randomColor(),
      type,
    };
  };

  // ➕ Add shape
  const addShape = (type: ShapeType) => {
    if (canvasRef.current) {
      const newShape = getRandomProps(canvasRef.current, type);
      setShapes((prev) => [...prev, newShape]);
    }
  };

  // 🎨 Draw shapes
  const drawShapes = (ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    shapes.forEach((shape) => {
      ctx.fillStyle = shape.color;
      ctx.beginPath();
      if (shape.type === "circle") {
        ctx.arc(shape.x, shape.y, shape.size / 2, 0, Math.PI * 2);
      } else if (shape.type === "rect") {
        ctx.rect(
          shape.x - shape.size / 2,
          shape.y - shape.size / 2,
          shape.size,
          shape.size
        );
      } else if (shape.type === "triangle") {
        ctx.moveTo(shape.x, shape.y - shape.size / 2);
        ctx.lineTo(shape.x + shape.size / 2, shape.y + shape.size / 2);
        ctx.lineTo(shape.x - shape.size / 2, shape.y + shape.size / 2);
        ctx.closePath();
      }
      ctx.fill();
    });
  };

  // 🧭 Hit test
  const isInsideShape = (x: number, y: number, shape: Shape) => {
    if (shape.type === "circle") {
      const dx = x - shape.x;
      const dy = y - shape.y;
      return Math.sqrt(dx * dx + dy * dy) < shape.size / 2;
    } else if (shape.type === "rect" || shape.type === "triangle") {
      return (
        x > shape.x - shape.size / 2 &&
        x < shape.x + shape.size / 2 &&
        y > shape.y - shape.size / 2 &&
        y < shape.y + shape.size / 2
      );
    }
    return false;
  };

  // 🖱️ Mouse handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Check topmost shape first
    for (let i = shapes.length - 1; i >= 0; i--) {
      if (isInsideShape(mouseX, mouseY, shapes[i])) {
        setDragging(i);
        setOffset({ x: mouseX - shapes[i].x, y: mouseY - shapes[i].y });
        return;
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (dragging === null) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    setShapes((prev) => {
      const updated = [...prev];
      const shape = updated[dragging];
      const newX = mouseX - offset.x;
      const newY = mouseY - offset.y;
      const half = shape.size / 2;

      updated[dragging] = {
        ...shape,
        x: clamp(newX, half, rect.width - half),
        y: clamp(newY, half, rect.height - half),
      };
      return updated;
    });
  };

  const handleMouseUp = () => setDragging(null);

  // 🪄 Initialize canvas
  useEffect(() => {
    if (canvasRef.current) {
      canvasRef.current.width = canvasRef.current.clientWidth;
      canvasRef.current.height = canvasRef.current.clientHeight;
      prevSize.current = {
        width: canvasRef.current.clientWidth,
        height: canvasRef.current.clientHeight,
      };
    }
  }, []);

  // 🔁 Draw shapes and resize behavior
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawShapes(ctx);

    const resizeCanvas = () => {
      const newWidth = canvas.clientWidth;
      const newHeight = canvas.clientHeight;
      const scaleX = newWidth / prevSize.current.width;
      const scaleY = newHeight / prevSize.current.height;

      setShapes((prev) =>
        prev.map((shape) => {
          const scaled = {
            ...shape,
            x: shape.x * scaleX,
            y: shape.y * scaleY,
            size: shape.size * ((scaleX + scaleY) / 2),
          };
          const half = scaled.size / 2;
          return {
            ...scaled,
            x: clamp(scaled.x, half, newWidth - half),
            y: clamp(scaled.y, half, newHeight - half),
          };
        })
      );

      prevSize.current = { width: newWidth, height: newHeight };
      canvas.width = newWidth;
      canvas.height = newHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) drawShapes(ctx);
    };

    window.addEventListener("resize", resizeCanvas);
    return () => window.removeEventListener("resize", resizeCanvas);
  }, [shapes]);

  // 🧱 UI
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-500 to-zinc-600">
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        className="max-w-4xl w-full h-[70vh] rounded-xl shadow-lg border-2 border-slate-100 bg-slate-300 mb-8 cursor-move"
      />
      <div className="flex gap-4">
        <button
          onClick={() => addShape("circle")}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
        >
          Circle
        </button>
        <button
          onClick={() => addShape("rect")}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
        >
          Rectangle
        </button>
        <button
          onClick={() => addShape("triangle")}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
        >
          Triangle
        </button>
      </div>
    </div>
  );
}
