#include <iostream>
#include <sstream>
#include <string>

class BST {
private:
    struct Node {
        int value;
        Node* left;
        Node* right;
        Node(int v) {
            value = v;
            left = nullptr;
            right = nullptr;
        }
    };
    Node* root = nullptr;
public:
    Node* insert(Node* node, int value) {
        if (node == nullptr) {
            return new Node(value);
        }
        if (value < node->value) {
            node->left = insert(node->left, value);
        } else if (value > node->value) {
            node->right = insert(node->right, value);
        } else if (value == node->value) {
            return node;
        }
        return node;
    }

    Node* findMin(Node* node) {
        while (node->left != nullptr) {
            node = node->left;
        }
        return node;
    }

    Node* erase(Node* node, int value) {
        if (node == nullptr) {
            return nullptr;
        }
        if (value < node->value) {
            node->left = erase(node->left, value);
        } else if (value > node->value) {
            node->right = erase(node->right, value);
        } else {
            if (node->left == nullptr) {
                Node* temp = node->right;
                delete node;
                return temp;
            }
            if (node->right == nullptr) {
                Node* temp = node->left;
                delete node;
                return temp;
            }
            Node* temp = findMin(node->right);
            node->value = temp->value;
            node->right = erase(node->right, temp->value);
        }
        return node;
    }

    bool find(Node* node, int value){
        if (node == nullptr) {
            return false;
        }
        if (value == node->value) {
            return true;
        }
        if (value < node->value) {
            return find(node->left, value);
        }
        return find(node->right, value);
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

        output << "{\"value\":" << node->value << ",\"left\":";
        serialize(node->left, output);
        output << ",\"right\":";
        serialize(node->right, output);
        output << "}";
    }

public:
    BST() {
        root = nullptr;
    }

    ~BST() {
        clear(root);
    }

    BST(const BST&) = delete;
    BST& operator=(const BST&) = delete;

    void insert(int value) {
        root = insert(root, value);
    }

    void erase(int value) {
        root = erase(root, value);
    }

    bool find(int value){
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
