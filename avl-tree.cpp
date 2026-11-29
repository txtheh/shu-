#include <iostream>
#include <sstream>
#include <string>

class AVL {
private:
    struct Node {
        int value;
        int height;
        Node* left;
        Node* right;

        Node(int value) {
            this->value = value;
            height = 1;
            left = nullptr;
            right = nullptr;
        }
    };

    Node* root;

    int getHeight(Node* node) const {
        if (node == nullptr) {
            return 0;
        }

        return node->height;
    }

    int getBalance(Node* node) const {
        if (node == nullptr) {
            return 0;
        }

        return getHeight(node->left) - getHeight(node->right);
    }

    void updateHeight(Node* node) {
        int leftHeight = getHeight(node->left);
        int rightHeight = getHeight(node->right);

        if (leftHeight > rightHeight) {
            node->height = leftHeight + 1;
        } else {
            node->height = rightHeight + 1;
        }
    }

    Node* rotateRight(Node* node) {
        Node* leftChild = node->left;
        Node* subtree = leftChild->right;

        leftChild->right = node;
        node->left = subtree;

        updateHeight(node);
        updateHeight(leftChild);

        return leftChild;
    }

    Node* rotateLeft(Node* node) {
        Node* rightChild = node->right;
        Node* subtree = rightChild->left;

        rightChild->left = node;
        node->right = subtree;

        updateHeight(node);
        updateHeight(rightChild);

        return rightChild;
    }

    Node* balance(Node* node) {
        if (node == nullptr) {
            return nullptr;
        }

        updateHeight(node);

        int factor = getBalance(node);

        if (factor > 1) {
            if (getBalance(node->left) < 0) {
                node->left = rotateLeft(node->left);
            }

            return rotateRight(node);
        }

        if (factor < -1) {
            if (getBalance(node->right) > 0) {
                node->right = rotateRight(node->right);
            }

            return rotateLeft(node);
        }

        return node;
    }

    Node* insert(Node* node, int value) {
        if (node == nullptr) {
            return new Node(value);
        }

        if (value < node->value) {
            node->left = insert(node->left, value);
        } else if (value > node->value) {
            node->right = insert(node->right, value);
        } else {
            return node;
        }

        return balance(node);
    }

    Node* findMin(Node* node) const {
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
            if (node->left == nullptr || node->right == nullptr) {
                Node* temp = node->left;

                if (temp == nullptr) {
                    temp = node->right;
                }

                delete node;
                return temp;
            }

            Node* temp = findMin(node->right);
            node->value = temp->value;
            node->right = erase(node->right, temp->value);
        }

        return balance(node);
    }

    bool find(Node* node, int value) const {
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

        output << "{\"value\":" << node->value << ",\"height\":" << node->height << ",\"left\":";
        serialize(node->left, output);
        output << ",\"right\":";
        serialize(node->right, output);
        output << "}";
    }

public:
    AVL() {
        root = nullptr;
    }

    ~AVL() {
        clear(root);
    }

    AVL(const AVL&) = delete;
    AVL& operator=(const AVL&) = delete;

    void insert(int value) {
        root = insert(root, value);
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
