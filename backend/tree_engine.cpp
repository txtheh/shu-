#include "../bst-tree.cpp"
#include "../avl-tree.cpp"
#include "../rb-tree.cpp"
#include "../pivo.cpp"
#include "../splay-tree.cpp"
#include "../b-tree.cpp"

#include <iostream>
#include <set>
#include <sstream>
#include <string>

int main() {
    BST bst;
    AVL avl;
    RBTree rbTree;
    Treap treap;
    SplayTree splayTree;
    BTree bTree;

    bool synchronized = true;
    std::set<int> values[6];

    auto insertOne = [&](int tree, int value) {
        if (tree == 0) bst.insert(value);
        else if (tree == 1) avl.insert(value);
        else if (tree == 2) rbTree.insert(value);
        else if (tree == 3) treap.insert(value);
        else if (tree == 4) splayTree.insert(value);
        else bTree.insert(value);

        values[tree].insert(value);
    };

    auto eraseOne = [&](int tree, int value) {
        if (tree == 0) bst.erase(value);
        else if (tree == 1) avl.erase(value);
        else if (tree == 2) rbTree.erase(value);
        else if (tree == 3) treap.erase(value);
        else if (tree == 4) splayTree.erase(value);
        else bTree.erase(value);

        values[tree].erase(value);
    };

    auto resetOne = [&](int tree) {
        if (tree == 0) bst.clearTree();
        else if (tree == 1) avl.clearTree();
        else if (tree == 2) rbTree.clearTree();
        else if (tree == 3) treap.clearTree();
        else if (tree == 4) splayTree.clearTree();
        else bTree.clearTree();

        values[tree].clear();
    };

    auto insertValue = [&](int tree, int value) {
        if (synchronized) {
            for (int i = 0; i < 6; i++) insertOne(i, value);
        } else {
            insertOne(tree, value);
        }
    };

    auto eraseValue = [&](int tree, int value) {
        if (synchronized) {
            for (int i = 0; i < 6; i++) eraseOne(i, value);
        } else {
            eraseOne(tree, value);
        }
    };

    auto resetTree = [&](int tree) {
        if (synchronized) {
            for (int i = 0; i < 6; i++) resetOne(i);
        } else {
            resetOne(tree);
        }
    };

    auto getTreeIndex = [](const std::string& name) {
        if (name == "AVL") return 1;
        if (name == "Red-Black") return 2;
        if (name == "Treap") return 3;
        if (name == "Splay") return 4;
        if (name == "B-Tree") return 5;
        return 0;
    };

    auto printState = [&]() {
        std::cout << "{\"synchronized\":" << (synchronized ? "true" : "false")
                  << ",\"trees\":{"
                  << "\"BST\":" << bst.getVisualization() << ","
                  << "\"AVL\":" << avl.getVisualization() << ","
                  << "\"Red-Black\":" << rbTree.getVisualization() << ","
                  << "\"Treap\":" << treap.getVisualization() << ","
                  << "\"Splay\":" << splayTree.getVisualization() << ","
                  << "\"B-Tree\":" << bTree.getVisualization()
                  << "},\"colorEvents\":" << rbTree.takeColorEventsJSON()
                  << "}" << std::endl;
    };

    int initial[] = {8, 3, 10, 1, 6, 9, 14, 4, 7, 13};

    for (int value : initial) {
        for (int i = 0; i < 6; i++) insertOne(i, value);
    }

    rbTree.takeColorEventsJSON();

    std::string line;

    while (std::getline(std::cin, line)) {
        std::istringstream input(line);
        std::string action;
        input >> action;

        if (action == "SNAPSHOT") {
            printState();
            continue;
        }

        if (action == "INSERT") {
            std::string treeName;
            int value;
            input >> treeName >> value;
            insertValue(getTreeIndex(treeName), value);
        } else if (action == "INSERT_BATCH") {
            std::string treeName;
            int count;
            input >> treeName >> count;
            int tree = getTreeIndex(treeName);

            for (int i = 0; i < count; i++) {
                int value;
                if (input >> value) insertValue(tree, value);
            }

            if (count > 100) rbTree.takeColorEventsJSON();
        } else if (action == "ERASE") {
            std::string treeName;
            int value;
            input >> treeName >> value;
            eraseValue(getTreeIndex(treeName), value);
        } else if (action == "RESET") {
            std::string treeName;
            input >> treeName;
            resetTree(getTreeIndex(treeName));
        } else if (action == "SYNC") {
            int enabled;
            input >> enabled;

            if (enabled && !synchronized) {
                std::set<int> common = values[0];
                for (int i = 1; i < 6; i++) {
                    common.insert(values[i].begin(), values[i].end());
                }

                for (int i = 0; i < 6; i++) {
                    resetOne(i);
                    for (int value : common) insertOne(i, value);
                }
            }

            synchronized = enabled != 0;
        }

        printState();
    }

    return 0;
}
