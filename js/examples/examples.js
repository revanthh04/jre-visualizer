// ═══════════════════════════════════════
// JRE Visualizer — Pre-loaded Examples
// ═══════════════════════════════════════

export const EXAMPLES = {
  'hello-world': {
    name: '1. Hello World',
    code: `public class HelloWorld {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
        System.out.println("Welcome to JRE Visualizer");
    }
}`
  },

  'variables-types': {
    name: '2. Variables & Types',
    code: `public class Variables {
    public static void main(String[] args) {
        int age = 25;
        double salary = 50000.50;
        String name = "John";
        boolean isActive = true;
        char grade = 'A';

        int sum = age + 10;
        double bonus = salary * 0.1;

        System.out.println("Name: " + name);
        System.out.println("Age: " + age);
        System.out.println("Salary: " + salary);
        System.out.println("Sum: " + sum);
        System.out.println("Bonus: " + bonus);
        System.out.println("Active: " + isActive);
    }
}`
  },

  'object-creation': {
    name: '3. Object Creation',
    code: `public class Student {
    String name;
    int age;

    Student(String name, int age) {
        this.name = name;
        this.age = age;
    }

    void display() {
        System.out.println("Name: " + name);
        System.out.println("Age: " + age);
    }

    public static void main(String[] args) {
        Student s1 = new Student("Alice", 20);
        Student s2 = new Student("Bob", 22);
        s1.display();
        s2.display();
    }
}`
  },

  'method-calls': {
    name: '4. Method Calls',
    code: `public class Calculator {
    static int add(int a, int b) {
        int result = a + b;
        return result;
    }

    static int multiply(int a, int b) {
        int result = a * b;
        return result;
    }

    static int compute(int x, int y) {
        int sum = add(x, y);
        int product = multiply(x, y);
        int total = sum + product;
        return total;
    }

    public static void main(String[] args) {
        int a = 5;
        int b = 3;
        int result = compute(a, b);
        System.out.println("Result: " + result);
    }
}`
  },

  'arrays': {
    name: '5. Arrays',
    code: `public class ArrayDemo {
    public static void main(String[] args) {
        int[] numbers = new int[5];

        for (int i = 0; i < 5; i++) {
            numbers[i] = i * 10;
        }

        int sum = 0;
        for (int i = 0; i < 5; i++) {
            sum = sum + numbers[i];
            System.out.println("numbers[" + i + "] = " + numbers[i]);
        }

        System.out.println("Sum = " + sum);
    }
}`
  },

  'static-vs-instance': {
    name: '6. Static vs Instance',
    code: `public class Counter {
    static int totalCount = 0;
    int instanceCount;

    Counter() {
        totalCount = totalCount + 1;
        instanceCount = totalCount;
    }

    void show() {
        System.out.println("Instance: " + instanceCount);
        System.out.println("Total: " + totalCount);
    }

    public static void main(String[] args) {
        System.out.println("Initial count: " + totalCount);
        Counter c1 = new Counter();
        c1.show();
        Counter c2 = new Counter();
        c2.show();
        Counter c3 = new Counter();
        c3.show();
    }
}`
  },

  'string-pool': {
    name: '7. String Pool',
    code: `public class StringPoolDemo {
    public static void main(String[] args) {
        String s1 = "Hello";
        String s2 = "Hello";
        String s3 = "World";

        System.out.println("s1 = " + s1);
        System.out.println("s2 = " + s2);
        System.out.println("s3 = " + s3);

        String greeting = s1 + " " + s3;
        System.out.println("Greeting: " + greeting);
    }
}`
  },

  'recursion': {
    name: '8. Recursion (Factorial)',
    code: `public class Factorial {
    static int factorial(int n) {
        if (n <= 1) {
            return 1;
        }
        int result = n * factorial(n - 1);
        return result;
    }

    public static void main(String[] args) {
        int n = 5;
        int result = factorial(n);
        System.out.println(n + "! = " + result);
    }
}`
  },

  'constructor-chaining': {
    name: '9. Constructor Chaining',
    code: `public class Box {
    int length;
    int width;
    int height;

    Box() {
        this(1, 1, 1);
    }

    Box(int side) {
        this(side, side, side);
    }

    Box(int length, int width, int height) {
        this.length = length;
        this.width = width;
        this.height = height;
    }

    int volume() {
        int vol = length * width * height;
        return vol;
    }

    public static void main(String[] args) {
        Box b1 = new Box();
        System.out.println("Default volume: " + b1.volume());

        Box b2 = new Box(5);
        System.out.println("Cube volume: " + b2.volume());

        Box b3 = new Box(2, 3, 4);
        System.out.println("Custom volume: " + b3.volume());
    }
}`
  },

  'garbage-collection': {
    name: '10. Garbage Collection',
    code: `public class GCDemo {
    String label;

    GCDemo(String label) {
        this.label = label;
    }

    void show() {
        System.out.println("Object: " + label);
    }

    public static void main(String[] args) {
        GCDemo obj1 = new GCDemo("First");
        GCDemo obj2 = new GCDemo("Second");
        GCDemo obj3 = new GCDemo("Third");

        obj1.show();
        obj2.show();
        obj3.show();

        obj1 = null;
        obj2 = null;

        System.out.println("obj1 and obj2 are now eligible for GC");
        obj3.show();
    }
}`
  }
};
