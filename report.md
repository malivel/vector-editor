# Лабораторная работа №4
## Растеризатор и вывод на Canvas

## 1. Цель работы

Целью лабораторной работы является изучение принципов низкоуровневой растеризации и формирование растрового изображения путем прямой манипуляции массивом пикселей в памяти (FrameBuffer).

В ходе работы необходимо реализовать программный движок рендеринга без использования встроенных высокоуровневых методов рисования Canvas (таких как `fillRect`, `arc` или `lineTo`), освоить алгоритмы адресации видеопамяти, математические принципы отрисовки линий и фигур, а также механизмы смешивания цветов (Alpha Blending) для работы с прозрачностью.

---

## 2. Теоретическая часть

### 2.1 Структура памяти и линейный буфер
Изображение в оперативной памяти компьютера представляется в виде одномерного линейного массива байт. Для кодирования цвета в формате RGBA каждому пикселю отводится 4 байта. В Web API доступ к этой памяти осуществляется через объект `ImageData`, свойство `data` которого является массивом типа `Uint8ClampedArray`.

Для обращения к конкретному пикселю по координатам $(x, y)$ используется формула адресации:
$$ Index(x, y) = (y \cdot Width + x) \cdot 4 $$

### 2.2 Поддержка High DPI (Retina)
На современных экранах один логический пиксель (единица измерения в CSS) может соответствовать нескольким физическим пикселям матрицы. Соотношение определяется коэффициентом `devicePixelRatio` (DPR). Для обеспечения четкости растеризатор работает в физических координатах:
$$ Width_{phys} = Width_{css} \cdot DPR $$

### 2.3 Альфа-блендинг (Alpha Blending)
При наложении одного объекта поверх другого необходимо правильно смешать их цвета. В работе используется алгоритм композитинга **Source Over** (Porter-Duff). Результирующая прозрачность ($\alpha_{out}$) и цвет ($C_{out}$) вычисляются по формулам:
$$ \alpha_{out} = \alpha_{src} + \alpha_{dst} \cdot (1 - \alpha_{src}) $$
$$ C_{out} = \frac{C_{src} \cdot \alpha_{src} + C_{dst} \cdot \alpha_{dst} \cdot (1 - \alpha_{src})}{\alpha_{out}} $$

### 2.4 Алгоритмы растеризации линий
*   **Брезенхем:** Целочисленный алгоритм отрисовки отрезков. Использует накопленную ошибку для принятия решения о переходе на следующий пиксель. Высокая производительность, но наличие эффекта "лестницы" (алиасинг).
*   **Сяолинь Ву (Xiaolin Wu):** Алгоритм сглаживания. Отрисовывает два соседних пикселя с разной интенсивностью прозрачности, зависящей от расстояния до идеальной прямой линии. Обеспечивает визуальную плавность.

---

## 3. Реализация

Разработка велась в классе `RasterRenderer`, расположенном в файле `src/lib/raster/RasterRenderer.ts`. Ниже приведены ключевые методы и их реализация.

### 3.1 Управление памятью
Ключевой метод `idx(x, y)` реализует вычисление индекса в одномерном массиве. Метод также выполняет проверку границ холста, чтобы предотвратить выход за пределы массива.

**Код реализации:**
```typescript
// Вычисление индекса в линейном массиве (Row-major раскладка)
private idx(x: number, y: number): number {
  // Проверка границ, чтобы не выйти за пределы массива
  if (x < 0 || x >= this.width || y < 0 || y >= this.height) return -1;
  return (y * this.width + x) * 4;
}
```

### 3.2 Alpha Blending
Для реализации алгоритма Ву и прозрачных фигур был написан метод blendPixel. Он считывает текущие значения цвета из буфера, применяет формулу Source Over и записывает результат обратно. Это критически важно для корректного отображения полупрозрачных кругов поверх других фигур.
Код реализации:

```typescript
// Альфа-блендинг (Porter-Duff Source Over)
private blendPixel(x: number, y: number, color: RGBA, alphaFactor = 1) {
  const i = this.idx(x, y);
  if (i === -1) return;

  // Интенсивность альфа-канала
  const srcA = Math.round(color.a * alphaFactor);
  if (srcA <= 0) return;

  // Если альфа полная, просто перезаписываем (оптимизация)
  if (srcA === 255) {
    this.buf[i] = color.r;
    this.buf[i + 1] = color.g;
    this.buf[i + 2] = color.b;
    this.buf[i + 3] = 255;
    return;
  }

  // Чтение текущего пикселя из буфера
  const dstA = this.buf[i + 3];
  const invSrcA = (255 - srcA) / 255;
  
  // Расчет результирующей альфы
  const outA = srcA + dstA * invSrcA;
  if (outA === 0) return;

  // Расчет результирующего цвета (смешивание каналов R, G, B)
  this.buf[i]   = clampByte((color.r * srcA + this.buf[i]   * dstA * invSrcA) / outA);
  this.buf[i+1] = clampByte((color.g * srcA + this.buf[i+1] * dstA * invSrcA) / outA);
  this.buf[i+2] = clampByte((color.b * srcA + this.buf[i+2] * dstA * invSrcA) / outA);
  this.buf[i+3] = clampByte(outA);
}
```

### 3.3 Растеризация линий (Алгоритм Ву)
Метод drawLineWu реализует антиалиасинг. Он определяет основную ось (по которой идет больше пикселей), транспонирует координаты, если линия вертикальная, и отрисовывает пиксели с учетом дробной части координат (weight), смешивая их с фоном.
Код реализации:

```typescript
// Алгоритм Сяолиня Ву для сглаживания линий
drawLineWu(x0: number, y0: number, x1: number, y1: number, color: RGBA) {
  // Проверка крутизны линии
  const steep = Math.abs(y1 - y0) > Math.abs(x1 - x0);
  if (steep) { [x0, y0] = [y0, x0]; [x1, y1] = [y1, x1]; }
  if (x0 > x1) { [x0, x1] = [x1, x0]; [y0, y1] = [y1, y0]; }

  const dx = x1 - x0, dy = y1 - y0;
  const gradient = dx === 0 ? 1 : dy / dx;
  let intery = y0;

  // Основной цикл отрисовки
  for (let x = Math.floor(x0); x <= Math.floor(x1); x++) {
    const yInt = Math.floor(intery);
    const weight = intery - yInt; // Вес для интерполяции
    
    // Рисуем два пикселя с разной прозрачностью
    this.blendPixel(steep ? yInt : x, steep ? x : yInt, color, 1 - weight);
    this.blendPixel(steep ? yInt + 1 : x, steep ? x : yInt + 1, color, weight);
    
    intery += gradient;
  }
}
```

### 3.4 Заполнение фигур (Scanline)
Для заливки многоугольников используется алгоритм сканирующих строк. Метод находит пересечения ребер многоугольника с каждой горизонтальной строкой, сортирует их и заполняет промежутки.
Код реализации:

```typescript
// Заливка многоугольника алгоритмом сканирующих строк
fillPolygon(points: { x: number; y: number }[], color: RGBA) {
  if (points.length < 3) return;

  let minY = Infinity, maxY = -Infinity;
  for (const p of points) { minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }

  // Проходим по каждой строке Y
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const intersections: number[] = [];
    
    // Находим пересечения ребер со строкой y
    for (let i = 0; i < points.length; i++) {
      const p1 = points[i], p2 = points[(i + 1) % points.length];
      if ((p1.y > y) !== (p2.y > y)) {
        const x = p1.x + (y - p1.y) / (p2.y - p1.y) * (p2.x - p1.x);
        intersections.push(x);
      }
    }
    
    // Сортируем точки пересечения и заполняем промежутки
    intersections.sort((a, b) => a - b);
    for (let i = 0; i < intersections.length - 1; i += 2) {
      this.drawHSpan(y, intersections[i], intersections[i + 1], color);
    }
  }
}
```

### 3.5 Живой цикл и интеграция
Рендеринг выполняется в компоненте Editor внутри цикла requestAnimationFrame. Это обеспечивает постоянную перерисовку кадра при изменении параметров UI.
Код интеграции:

```typescript
useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new RasterRenderer(canvas);
    rendererRef.current = renderer;

    let raf: number;
    const frame = () => {
      const r = rendererRef.current;
      if (!r) return;

      r.setLineAlgorithm(s.lineAlg);
      r.beginFrame(true); // Очистка буфера

      // ... (отрисовка примитивов) ...

      r.commit(); // Вывод на экран
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
}, []);
```

## 4. Выводы
- В ходе выполнения лабораторной работы был создан программный растеризатор с нуля.
- Освоены принципы прямой адресации видеопамяти и работы с линейным буфером Uint8ClampedArray.
- Реализованы базовые алгоритмы компьютерной графики: отрисовка отрезков (Брезенхем и Ву), заполнение полигонов (Scanline) и композитинг прозрачности.