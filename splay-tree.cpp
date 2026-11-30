
#include <iostream>
#include <sstream>
#include <string>

class SplayTree {
private:
    struct Node {
        int value;
        Node* left;
        Node* right;
        Node* parent;

        explicit Node(int value) {
            this->value = value;
            left = nullptr;
            right = nullptr;
            parent = nullptr;
        }
    };

    Node* root;

    void rotateLeft(Node* node) {
        Node* rightChild = node->right;
        node->right = rightChild->left;

        if (rightChild->left != nullptr) {
            rightChild->left->parent = node;
        }

        rightChild->parent = node->parent;

        if (node->parent == nullptr) {
            root = rightChild;
        } else if (node == node->parent->left) {
            node->parent->left = rightChild;
        } else {
            node->parent->right = rightChild;
        }

        rightChild->left = node;
        node->parent = rightChild;
    }

    void rotateRight(Node* node) {
        Node* leftChild = node->left;
        node->left = leftChild->right;

        if (leftChild->right != nullptr) {
            leftChild->right->parent = node;
        }

        leftChild->parent = node->parent;

        if (node->parent == nullptr) {
            root = leftChild;
        } else if (node == node->parent->right) {
            node->parent->right = leftChild;
        } else {
            node->parent->left = leftChild;
        }

        leftChild->right = node;
        node->parent = leftChild;
    }

    void splay(Node* node) {
        while (node != nullptr && node->parent != nullptr) {
            Node* parent = node->parent;
            Node* grandparent = parent->parent;

            if (grandparent == nullptr) {
                if (node == parent->left) {
                    rotateRight(parent);
                } else {
                    rotateLeft(parent);
                }
            } else if (node == parent->left && parent == grandparent->left) {
                rotateRight(grandparent);
                rotateRight(parent);
            } else if (node == parent->right && parent == grandparent->right) {
                rotateLeft(grandparent);
                rotateLeft(parent);
            } else if (node == parent->right && parent == grandparent->left) {
                rotateLeft(parent);
                rotateRight(grandparent);
            } else {
                rotateRight(parent);
                rotateLeft(grandparent);
            }
        }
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
    SplayTree() {
        root = nullptr;
    }

    ~SplayTree() {
        clear(root);
    }

    SplayTree(const SplayTree&) = delete;
    SplayTree& operator=(const SplayTree&) = delete;

    void insert(int value) {
        if (root == nullptr) {
            root = new Node(value);
            return;
        }

        Node* current = root;
        Node* last = nullptr;

        while (current != nullptr) {
            last = current;

            if (value < current->value) {
                current = current->left;
            } else if (value > current->value) {
                current = current->right;
            } else {
                splay(current);
                return;
            }
        }

        splay(last);

        Node* node = new Node(value);

        if (value < root->value) {
            node->left = root->left;

            if (node->left != nullptr) {
                node->left->parent = node;
            }

            node->right = root;
            root->left = nullptr;
            root->parent = node;
        } else {
            node->right = root->right;

            if (node->right != nullptr) {
                node->right->parent = node;
            }

            node->left = root;
            root->right = nullptr;
            root->parent = node;
        }

        root = node;
    }

    void erase(int value) {
        Node* current = root;
        Node* last = nullptr;

        while (current != nullptr) {
            last = current;

            if (value < current->value) {
                current = current->left;
            } else if (value > current->value) {
                current = current->right;
            } else {
                splay(current);

                Node* leftSubtree = root->left;
                Node* rightSubtree = root->right;

                if (leftSubtree != nullptr) {
                    leftSubtree->parent = nullptr;
                }

                if (rightSubtree != nullptr) {
                    rightSubtree->parent = nullptr;
                }

                delete root;

                if (leftSubtree == nullptr) {
                    root = rightSubtree;
                } else {
                    root = leftSubtree;
                    Node* maximum = root;

                    while (maximum->right != nullptr) {
                        maximum = maximum->right;
                    }

                    splay(maximum);
                    root->right = rightSubtree;

                    if (rightSubtree != nullptr) {
                        rightSubtree->parent = root;
                    }
                }

                return;
            }
        }

        if (last != nullptr) {
            splay(last);
        }
    }

    bool find(int value) {
        Node* current = root;
        Node* last = nullptr;

        while (current != nullptr) {
            last = current;

            if (value == current->value) {
                splay(current);
                return true;
            }

            if (value < current->value) {
                current = current->left;
            } else {
                current = current->right;
            }
        }

        if (last != nullptr) {
            splay(last);
        }

        return false;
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
