export interface CodeLanguageConfig {
  id: string;
  name: string;
  monaco: string;
  defaultCode: string;
}

export const CODE_LANGUAGES: Record<string, CodeLanguageConfig> = {
  python: {
    id: 'python',
    name: 'Python',
    monaco: 'python',
    defaultCode:
      'name = input("Enter your name: ")\nprint(f"Hello, {name}!")\n',
  },
  javascript: {
    id: 'javascript',
    name: 'JavaScript',
    monaco: 'javascript',
    defaultCode:
      'const readline = require("readline").createInterface({\n  input: process.stdin,\n  output: process.stdout\n});\n\nreadline.question("What is your name? ", name => {\n  console.log(`Hello, ${name}!`);\n  readline.close();\n});',
  },
  typescript: {
    id: 'typescript',
    name: 'TypeScript',
    monaco: 'typescript',
    defaultCode:
      'const greeting: string = "Hello, TypeScript!";\nconsole.log(greeting);',
  },
  java: {
    id: 'java',
    name: 'Java',
    monaco: 'java',
    defaultCode:
      'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner scanner = new Scanner(System.in);\n        System.out.print("Enter your name: ");\n        String name = scanner.nextLine();\n        System.out.println("Hello, " + name + "!");\n    }\n}',
  },
  c: {
    id: 'c',
    name: 'C',
    monaco: 'c',
    defaultCode:
      '#include <stdio.h>\n\nint main() {\n    char name[100];\n    printf("Enter your name: ");\n    scanf("%s", name);\n    printf("Hello, %s!\\n", name);\n    return 0;\n}',
  },
  cpp: {
    id: 'cpp',
    name: 'C++',
    monaco: 'cpp',
    defaultCode:
      '#include <iostream>\n#include <string>\n\nint main() {\n    std::string name;\n    std::cout << "Enter your name: ";\n    std::getline(std::cin, name);\n    std::cout << "Hello, " << name << "!" << std::endl;\n    return 0;\n}',
  },
  go: {
    id: 'go',
    name: 'Go',
    monaco: 'go',
    defaultCode:
      'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Hello, Go!")\n}',
  },
  r: {
    id: 'r',
    name: 'R',
    monaco: 'r',
    defaultCode: 'print("Hello, R!")',
  },
  sqlite: {
    id: 'sqlite',
    name: 'SQLite',
    monaco: 'sql',
    defaultCode:
      'CREATE TABLE test (id INTEGER PRIMARY KEY, val TEXT);\nINSERT INTO test (val) VALUES ("Hello, SQLite!");\nSELECT * FROM test;',
  },
  apex: {
    id: 'apex',
    name: 'Apex',
    monaco: 'java',
    defaultCode:
      'public class HelloWorld {\n    public static void greet() {\n        System.debug("Hello, Apex!");\n    }\n}\nHelloWorld.greet();',
  },
};

export const CODE_LANGUAGE_LIST = Object.values(CODE_LANGUAGES);

/** Languages shown in lesson assignment submit dropdown (compiler-compatible). */
export const ASSIGNMENT_CODE_LANGUAGES = CODE_LANGUAGE_LIST.filter((l) =>
  ['javascript', 'typescript', 'python', 'java', 'cpp', 'go', 'c'].includes(
    l.id,
  ),
);

export const ASSIGNMENT_STARTER: Record<string, string> = {
  javascript:
    '// Write your JavaScript solution\nfunction solve() {\n  \n}\n',
  typescript:
    '// Write your TypeScript solution\nfunction solve(): void {\n  \n}\n',
  python: '# Write your Python solution\ndef solve():\n    pass\n',
  java: 'public class Main {\n    public static void main(String[] args) {\n        \n    }\n}',
  cpp:
    '#include <iostream>\nusing namespace std;\n\nint main() {\n    return 0;\n}\n',
  c: '#include <stdio.h>\n\nint main() {\n    return 0;\n}',
  go: 'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Hello")\n}',
};
