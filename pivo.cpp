#include <iostream>
#include <random>
#include <sstream>
#include <string>

class Treap {
private:
    struct Node {
        int value;
        unsigned int priority;
        Node* left;
        Node* right;

        Node(int value, unsigned int priority) {
            this->value = value;
            this->priority = priority;
            left = nullptr;
            right = nullptr;
        }
    };

    Node* root;
    std::mt19937 generator;

    void split(Node* node, int value, Node*& left, Node*& right) {
        if (node == nullptr) {
            left = nullptr;
            right = nullptr;
            return;
        }

        if (node->value < value) {
            split(node->right, value, node->right, right);
            left = node;
        } else {
            split(node->left, value, left, node->left);
            right = node;
        }
    }

    Node* merge(Node* left, Node* right) {
        if (left == nullptr) {
            return right;
        }

        if (right == nullptr) {
            return left;
        }

        if (left->priority > right->priority) {
            left->right = merge(left->right, right);
            return left;
        }

        right->left = merge(left, right->left);
        return right;
    }

    Node* erase(Node* node, int value) {
        if (node == nullptr) {
            return nullptr;
        }

        if (value == node->value) {
            Node* temp = merge(node->left, node->right);
            delete node;
            return temp;
        }

        if (value < node->value) {
            node->left = erase(node->left, value);
        } else {
            node->right = erase(node->right, value);
        }

        return node;
    }

    bool find(Node* node, int value) const {
        while (node != nullptr) {
            if (value == node->value) {
                return true;
            }

            if (value < node->value) {
                node = node->left;
            } else {
                node = node->right;
            }
        }

        return false;
    }

    void printInOrder(Node* node) const {
        if (node == nullptr) {
            return;
        }

        printInOrder(node->left);
        std::cout << node->value << ' ';
        printInOrder(node->right);
    }

    void clear(Node* node) {
        if (node == nullptr) {
            return;
        }

        clear(node->left);
        clear(node->right);
        delete node;
    }

    void serialize(Node* node, std::ostringstream& output) const {
        if (node == nullptr) {
            output << "null";
            return;
        }

        output << "{\"value\":" << node->value << ",\"priority\":" << node->priority << ",\"left\":";
        serialize(node->left, output);
        output << ",\"right\":";
        serialize(node->right, output);
        output << "}";
    }

public:
    Treap() : root(nullptr), generator(std::random_device{}()) {}

    ~Treap() {
        clear(root);
    }

    Treap(const Treap&) = delete;
    Treap& operator=(const Treap&) = delete;

    void insert(int value) {
        if (find(root, value)) {
            return;
        }

        Node* node = new Node(value, generator());

        Node* left;
        Node* right;

        split(root, value, left, right);
        root = merge(merge(left, node), right);
    }

    void erase(int value) {
        root = erase(root, value);
    }

    bool find(int value) const {
        return find(root, value);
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
