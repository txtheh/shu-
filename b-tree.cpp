
#include <iostream>
#include <vector>
#include <algorithm>
#include <sstream>
#include <string>

class BTree {
private:
    static constexpr int T = 2;

    struct Node {
        bool leaf;
        std::vector<int> keys;
        std::vector<Node*> children;

        explicit Node(bool leaf) {
            this->leaf = leaf;
        }
    };

    Node* root;

    Node* findNode(Node* node, int value) const {
        if (node == nullptr) {
            return nullptr;
        }

        int index = 0;

        while (index < node->keys.size() && value > node->keys[index]) {
            index++;
        }

        if (index < node->keys.size() && node->keys[index] == value) {
            return node;
        }

        if (node->leaf) {
            return nullptr;
        }

        return findNode(node->children[index], value);
    }

    void splitChild(Node* parent, int index) {
        Node* fullChild = parent->children[index];
        Node* newChild = new Node(fullChild->leaf);

        int middle = fullChild->keys[T - 1];

        newChild->keys.assign(
            fullChild->keys.begin() + T,
            fullChild->keys.end()
        );

        fullChild->keys.resize(T - 1);

        if (!fullChild->leaf) {
            newChild->children.assign(
                fullChild->children.begin() + T,
                fullChild->children.end()
            );

            fullChild->children.resize(T);
        }

        parent->keys.insert(parent->keys.begin() + index, middle);
        parent->children.insert(parent->children.begin() + index + 1, newChild);
    }

    void insertNonFull(Node* node, int value) {
        int index = node->keys.size() - 1;

        if (node->leaf) {
            node->keys.insert(
                std::lower_bound(node->keys.begin(), node->keys.end(), value),
                value
            );
            return;
        }

        while (index >= 0 && value < node->keys[index]) {
            index--;
        }

        index++;

        if (node->children[index]->keys.size() == 2 * T - 1) {
            splitChild(node, index);

            if (value > node->keys[index]) {
                index++;
            }
        }

        insertNonFull(node->children[index], value);
    }

    int findKey(Node* node, int value) const {
        int index = 0;

        while (index < node->keys.size() && node->keys[index] < value) {
            index++;
        }

        return index;
    }

    int getPredecessor(Node* node, int index) const {
        Node* current = node->children[index];

        while (!current->leaf) {
            current = current->children.back();
        }

        return current->keys.back();
    }

    int getSuccessor(Node* node, int index) const {
        Node* current = node->children[index + 1];

        while (!current->leaf) {
            current = current->children.front();
        }

        return current->keys.front();
    }

    void borrowFromPrevious(Node* node, int index) {
        Node* child = node->children[index];
        Node* sibling = node->children[index - 1];

        child->keys.insert(child->keys.begin(), node->keys[index - 1]);

        if (!child->leaf) {
            child->children.insert(
                child->children.begin(),
                sibling->children.back()
            );

            sibling->children.pop_back();
        }

        node->keys[index - 1] = sibling->keys.back();
        sibling->keys.pop_back();
    }

    void borrowFromNext(Node* node, int index) {
        Node* child = node->children[index];
        Node* sibling = node->children[index + 1];

        child->keys.push_back(node->keys[index]);

        if (!child->leaf) {
            child->children.push_back(sibling->children.front());
            sibling->children.erase(sibling->children.begin());
        }

        node->keys[index] = sibling->keys.front();
        sibling->keys.erase(sibling->keys.begin());
    }

    void mergeChildren(Node* node, int index) {
        Node* child = node->children[index];
        Node* sibling = node->children[index + 1];

        child->keys.push_back(node->keys[index]);

        child->keys.insert(
            child->keys.end(),
            sibling->keys.begin(),
            sibling->keys.end()
        );

        if (!child->leaf) {
            child->children.insert(
                child->children.end(),
                sibling->children.begin(),
                sibling->children.end()
            );
        }

        node->keys.erase(node->keys.begin() + index);
        node->children.erase(node->children.begin() + index + 1);

        delete sibling;
    }

    void fillChild(Node* node, int index) {
        if (index > 0 && node->children[index - 1]->keys.size() >= T) {
            borrowFromPrevious(node, index);
        } else if (index < node->keys.size() &&
                   node->children[index + 1]->keys.size() >= T) {
            borrowFromNext(node, index);
        } else {
            if (index < node->keys.size()) {
                mergeChildren(node, index);
            } else {
                mergeChildren(node, index - 1);
            }
        }
    }

    void removeFromNonLeaf(Node* node, int index) {
        int value = node->keys[index];

        if (node->children[index]->keys.size() >= T) {
            int predecessor = getPredecessor(node, index);

            node->keys[index] = predecessor;
            remove(node->children[index], predecessor);
        } else if (node->children[index + 1]->keys.size() >= T) {
            int successor = getSuccessor(node, index);

            node->keys[index] = successor;
            remove(node->children[index + 1], successor);
        } else {
            mergeChildren(node, index);
            remove(node->children[index], value);
        }
    }

    void remove(Node* node, int value) {
        int index = findKey(node, value);

        if (index < node->keys.size() && node->keys[index] == value) {
            if (node->leaf) {
                node->keys.erase(node->keys.begin() + index);
            } else {
                removeFromNonLeaf(node, index);
            }

            return;
        }

        if (node->leaf) {
            return;
        }

        bool wasLastChild = (index == node->keys.size());

        if (node->children[index]->keys.size() < T) {
            fillChild(node, index);
        }

        if (wasLastChild && index > node->keys.size()) {
            remove(node->children[index - 1], value);
        } else {
            remove(node->children[index], value);
        }
    }

    void printInOrder(Node* node) const {
        if (node == nullptr) {
            return;
        }

        for (int i = 0; i < node->keys.size(); i++) {
            if (!node->leaf) {
                printInOrder(node->children[i]);
            }

            std::cout << node->keys[i] << ' ';
        }

        if (!node->leaf) {
            printInOrder(node->children.back());
        }
    }

    void clear(Node* node) {
        if (node == nullptr) {
            return;
        }

        for (Node* child : node->children) {
            clear(child);
        }

        delete node;
    }

    void serialize(Node* node, std::ostringstream& output) const {
        if (node == nullptr) {
            output << "null";
            return;
        }

        output << "{\"leaf\":" << (node->leaf ? "true" : "false") << ",\"keys\":[";
        for (std::size_t i = 0; i < node->keys.size(); i++) {
            if (i > 0) output << ",";
            output << node->keys[i];
        }

        output << "],\"children\":[";
        for (std::size_t i = 0; i < node->children.size(); i++) {
            if (i > 0) output << ",";
            serialize(node->children[i], output);
        }
        output << "]}";
    }

public:
    BTree() {
        root = nullptr;
    }

    ~BTree() {
        clear(root);
    }

    BTree(const BTree&) = delete;
    BTree& operator=(const BTree&) = delete;

    void insert(int value) {
        if (find(value)) {
            return;
        }

        if (root == nullptr) {
            root = new Node(true);
            root->keys.push_back(value);
            return;
        }

        if (root->keys.size() == 2 * T - 1) {
            Node* newRoot = new Node(false);
            newRoot->children.push_back(root);

            splitChild(newRoot, 0);
            root = newRoot;
        }

        insertNonFull(root, value);
    }

    void erase(int value) {
        if (root == nullptr || !find(value)) {
            return;
        }

        remove(root, value);

        if (root->keys.empty()) {
            Node* oldRoot = root;

            if (root->leaf) {
                root = nullptr;
            } else {
                root = root->children[0];
            }

            delete oldRoot;
        }
    }

    bool find(int value) const {
        return findNode(root, value) != nullptr;
    }

    void printInOrder() const {
        printInOrder(root);
        std::cout << '\n';
    }

    void clearTree() {
        clear(root);
        root = nullptr;
    }

    std::string getVisualization() const {
        std::ostringstream output;
        serialize(root, output);
        return output.str();
    }

};
