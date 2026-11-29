#include "../bst-tree.cpp"
#include "../avl-tree.cpp"
#include "../pivo.cpp"

#include <iostream>
#include <set>
#include <sstream>
#include <string>

int main() {
    BST bst;
    AVL avl;
    Treap treap;

    bool synchronized = true;
    std::set<int> values[3];

    auto insertOne = [&](int tree, int value) {
        if (tree == 0) {
            bst.insert(value);
        } else if (tree == 1) {
            avl.insert(value);
        } else {
            treap.insert(value);
        }

        values[tree].insert(value);
    };

    auto eraseOne = [&](int tree, int value) {
        if (tree == 0) {
            bst.erase(value);
        } else if (tree == 1) {
            avl.erase(value);
        } else {
            treap.erase(value);
        }

        values[tree].erase(value);
    };

    auto resetOne = [&](int tree) {
        if (tree == 0) {
            bst.clearTree();
        } else if (tree == 1) {
            avl.clearTree();
        } else {
            treap.clearTree();
        }

        values[tree].clear();
    };

    auto insertValue = [&](int tree, int value) {
        if (synchronized) {
            for (int i = 0; i < 3; i++) {
                insertOne(i, value);
            }
        } else {
            insertOne(tree, value);
        }
    };

    auto eraseValue = [&](int tree, int value) {
        if (synchronized) {
            for (int i = 0; i < 3; i++) {
                eraseOne(i, value);
            }
        } else {
            eraseOne(tree, value);
        }
    };

    auto resetTree = [&](int tree) {
        if (synchronized) {
            for (int i = 0; i < 3; i++) {
                resetOne(i);
            }
        } else {
            resetOne(tree);
        }
    };

    auto printState = [&]() {
        std::cout << "{\"synchronized\":" << (synchronized ? "true" : "false")
                  << ",\"trees\":{\"BST\":" << bst.getVisualization()
                  << ",\"AVL\":" << avl.getVisualization()
                  << ",\"Treap\":" << treap.getVisualization()
                  << "}}" << std::endl;
    };

    int initial[] = {8, 3, 10, 1, 6, 9, 14, 4, 7, 13};

    for (int value : initial) {
        insertOne(0, value);
        insertOne(1, value);
        insertOne(2, value);
    }

    std::string line;

    while (std::getline(std::cin, line)) {
        std::istringstream input(line);
        std::string action;
        input >> action;

        if (action == "SNAPSHOT") {
            printState();
            continue;
        } else if (action == "INSERT") {
            std::string treeName;
            int value;
            input >> treeName >> value;

            int tree = treeName == "AVL" ? 1 : treeName == "Treap" ? 2 : 0;
            insertValue(tree, value);
        } else if (action == "INSERT_BATCH") {
            std::string treeName;
            int count;
            input >> treeName >> count;

            int tree = treeName == "AVL" ? 1 : treeName == "Treap" ? 2 : 0;

            for (int i = 0; i < count; i++) {
                int value;
                if (input >> value) {
                    insertValue(tree, value);
                }
            }
        } else if (action == "ERASE") {
            std::string treeName;
            int value;
            input >> treeName >> value;

            int tree = treeName == "AVL" ? 1 : treeName == "Treap" ? 2 : 0;
            eraseValue(tree, value);
        } else if (action == "RESET") {
            std::string treeName;
            input >> treeName;

            int tree = treeName == "AVL" ? 1 : treeName == "Treap" ? 2 : 0;
            resetTree(tree);
        } else if (action == "SYNC") {
            int enabled;
            input >> enabled;

            if (enabled && !synchronized) {
                std::set<int> common = values[0];
                common.insert(values[1].begin(), values[1].end());
                common.insert(values[2].begin(), values[2].end());

                for (int i = 0; i < 3; i++) {
                    resetOne(i);
                    for (int value : common) {
                        insertOne(i, value);
                    }
                }
            }

            synchronized = enabled != 0;
        }

        printState();
    }

    return 0;
}
