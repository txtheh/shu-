
#include <iostream>
#include <cstddef>
#include <sstream>
#include <string>
#include <vector>

class RBTree {
private:
    enum Color {
        RED,
        BLACK
    };
    struct Node {
        int value;
        Color color;
        Node* left;
        Node* right;
        Node* parent;
        Node(int value, Color color, Node* nil) {
            this->value = value;
            this->color = color;
            left = nil;
            right = nil;
            parent = nil;
        }
    };
    struct ColorEvent { //json
        int value;
        Color color;
    };
    Node* nil;
    Node* root;
    std::vector<ColorEvent> colorEvents;
    void setColor(Node* node, Color color) {
        if (node == nil || node->color == color) {
            return;
        }
        node->color = color;
        colorEvents.push_back({node->value, color});
    }

    void recordNewColor(Node* node) { //新 цвет
        if (node != nil) {
            colorEvents.push_back({node->value, node->color});
        }
    }

    void leftRotate(Node* node) {
        Node* rightChild = node->right;
        node->right = rightChild->left;
        if (rightChild->left != nil) {
            rightChild->left->parent = node;
        }
        rightChild->parent = node->parent;
        if (node->parent == nil) {
            root = rightChild;
        } else if (node == node->parent->left) {
            node->parent->left = rightChild;
        } else {
            node->parent->right = rightChild;
        }
        rightChild->left = node;
        node->parent = rightChild;
    }

    void rightRotate(Node* node) {
        Node* leftChild = node->left;
        node->left = leftChild->right;
        if (leftChild->right != nil) {
            leftChild->right->parent = node;
        }
        leftChild->parent = node->parent;
        if (node->parent == nil) {
            root = leftChild;
        } else if (node == node->parent->right) {
            node->parent->right = leftChild;
        } else {
            node->parent->left = leftChild;
        }
        leftChild->right = node;
        node->parent = leftChild;
    }

    void insertFixup(Node* node) { // после вставки. род - 红
        while (node->parent->color == RED) {
            if (node->parent == node->parent->parent->left) {
                Node* uncle = node->parent->parent->right; // дядя и род в 黑, дед в 红
                if (uncle->color == RED) {
                    setColor(node->parent, BLACK);
                    setColor(uncle, BLACK);
                    setColor(node->parent->parent, RED);
                    node = node->parent->parent;
                } else { // дядя 黑, ЛП; поворот род ЛЛ
                    if (node == node->parent->right) {
                        node = node->parent;
                        leftRotate(node);
                    } // ЛЛ, род 黑, дед 红, поворот дед П
                    setColor(node->parent, BLACK);
                    setColor(node->parent->parent, RED);
                    rightRotate(node->parent->parent);
                }
            } else {
                Node* uncle = node->parent->parent->left;
                if (uncle->color == RED) {
                    setColor(node->parent, BLACK);
                    setColor(uncle, BLACK);
                    setColor(node->parent->parent, RED);
                    node = node->parent->parent;
                } else {
                    if (node == node->parent->left) {
                        node = node->parent;
                        rightRotate(node);
                    }
                    setColor(node->parent, BLACK);
                    setColor(node->parent->parent, RED);
                    leftRotate(node->parent->parent);
                }
            }
        }
        //корень 黑
        setColor(root, BLACK);
    }

    Node* findNode(int value) const {
        Node* node = root;
        while (node != nil && node->value != value) {
            if (value < node->value) {
                node = node->left;
            } else {
                node = node->right;
            }
        }
        return node;
    }

    Node* findMin(Node* node) const {
        while (node->left != nil) {
            node = node->left;
        }
        return node;
    }

    void transplant(Node* first, Node* second) { // переезд
        if (first->parent == nil) {
            root = second;
        } else if (first == first->parent->left) {
            first->parent->left = second;
        } else {
            first->parent->right = second;
        }
        second->parent = first->parent;
    }

    void eraseFixup(Node* node) { //правила удаления
        while (node != root && node->color == BLACK) {
            if (node == node->parent->left) {
                Node* sibling = node->parent->right;
                if (sibling->color == RED) { //брат - 红
                    setColor(sibling, BLACK); // перекрас в 黑
                    setColor(node->parent, RED);
                    leftRotate(node->parent);
                    sibling = node->parent->right;
                }
                if (sibling->left->color == BLACK && sibling->right->color == BLACK) {
                    if (sibling != nil) { // перекрас в 红
                        setColor(sibling, RED);
                    }
                    node = node->parent;
                } else {
                    if (sibling->right->color == BLACK) {
                        setColor(sibling->left, BLACK); // брат 黑， ближ плем - 红, ближ плем - 黑
                        setColor(sibling, RED);
                        rightRotate(sibling);
                        sibling = node->parent->right;
                    }
                    setColor(sibling, node->parent->color); // дальн плем - 红, род - 黑, дальн плем - 黑
                    setColor(node->parent, BLACK);
                    setColor(sibling->right, BLACK);
                    leftRotate(node->parent);
                    node = root;
                }
            } else {
                Node* sibling = node->parent->left;
                if (sibling->color == RED) {
                    setColor(sibling, BLACK);
                    setColor(node->parent, RED);
                    rightRotate(node->parent);
                    sibling = node->parent->left;
                }
                if (sibling->right->color == BLACK &&
                    sibling->left->color == BLACK) {
                    if (sibling != nil) {
                        setColor(sibling, RED);
                    }
                    node = node->parent;
                } else {
                    if (sibling->left->color == BLACK) {
                        setColor(sibling->right, BLACK);
                        setColor(sibling, RED);
                        leftRotate(sibling);
                        sibling = node->parent->left;
                    }
                    setColor(sibling, node->parent->color);
                    setColor(node->parent, BLACK);
                    setColor(sibling->left, BLACK);
                    rightRotate(node->parent);
                    node = root;
                }
            }
        }
        setColor(node, BLACK);
    }

    void printInOrder(Node* node) const {
        if (node == nil) {
            return;
        }
        printInOrder(node->left);
        std::cout << node->value << ' ';
        printInOrder(node->right);
    }

    void clear(Node* node) {
        if (node == nil) {
            return;
        }
        clear(node->left);
        clear(node->right);
        delete node;
    }

    void serialize(Node* node, std::ostringstream& output) const {
        if (node == nil) {
            output << "null";
            return;
        }

        output << "{\"value\":" << node->value
               << ",\"color\":\"" << (node->color == RED ? "RED" : "BLACK")
               << "\",\"left\":";
        serialize(node->left, output);
        output << ",\"right\":";
        serialize(node->right, output);
        output << "}";
    }

public:
    RBTree() {
        nil = new Node(0, BLACK, nullptr);
        nil->left = nil;
        nil->right = nil;
        nil->parent = nil;
        root = nil;
    }

    ~RBTree() {
        clear(root);
        delete nil;
    }

    RBTree(const RBTree&) = delete;
    RBTree& operator=(const RBTree&) = delete;

    void insert(int value) {
        Node* parent = nil;
        Node* current = root;

        while (current != nil) {
            parent = current;

            if (value == current->value) {
                return;
            }

            if (value < current->value) {
                current = current->left;
            } else {
                current = current->right;
            }
        }

        Node* node = new Node(value, RED, nil);
        node->parent = parent;

        if (parent == nil) {
            root = node;
        } else if (value < parent->value) {
            parent->left = node;
        } else {
            parent->right = node;
        }

        recordNewColor(node);
        insertFixup(node);
    }

    void erase(int value) {
        Node* node = findNode(value);
        if (node == nil) {
            return;
        }
        Node* moved = node;
        Color originalColor = moved->color;
        Node* child;
        if (node->left == nil) {
            child = node->right;
            transplant(node, node->right);
        } else if (node->right == nil) {
            child = node->left;
            transplant(node, node->left);
        } else {
            moved = findMin(node->right);
            originalColor = moved->color;
            child = moved->right;
            if (moved->parent == node) {
                child->parent = moved;
            } else {
                transplant(moved, moved->right);
                moved->right = node->right;
                moved->right->parent = moved;
            }
            transplant(node, moved);
            moved->left = node->left;
            moved->left->parent = moved;
            setColor(moved, node->color);
        }

        delete node;
        if (originalColor == BLACK) {
            eraseFixup(child);
        }
        if (root != nil) {
            root->parent = nil;
        }
        nil->parent = nil;
    }

    bool find(int value) const {
        return findNode(value) != nil;
    }
    void printInOrder() const {
        printInOrder(root);
        std::cout << '\n';
    }

    void clearTree() {
        clear(root);
        root = nil;
        nil->parent = nil;
    }

    std::string getVisualization() const {
        std::ostringstream output;
        serialize(root, output);
        return output.str();
    }


    std::string takeColorEventsJSON() {
        std::ostringstream output;
        output << "[";

        for (std::size_t i = 0; i < colorEvents.size(); i++) {
            if (i > 0) {
                output << ",";
            }

            output << "{\"value\":" << colorEvents[i].value
                   << ",\"color\":\""
                   << (colorEvents[i].color == RED ? "RED" : "BLACK")
                   << "\"}";
        }

        output << "]";
        colorEvents.clear();
        return output.str();
    }


};
