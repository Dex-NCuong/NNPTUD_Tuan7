var express = require('express');
var router = express.Router();
let inventorySchema = require('../schemas/inventories');

// GET /api/v1/inventories - Lấy tất cả inventory (có join với product)
router.get('/', async function (req, res, next) {
    try {
        let data = await inventorySchema.find().populate({
            path: 'product',
            select: 'title slug price description images category'
        });
        res.status(200).send(data);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

// GET /api/v1/inventories/:id - Lấy inventory theo ID (có join với product)
router.get('/:id', async function (req, res, next) {
    try {
        let result = await inventorySchema.findById(req.params.id).populate({
            path: 'product',
            select: 'title slug price description images category'
        });
        if (result) {
            res.status(200).send(result);
        } else {
            res.status(404).send({ message: 'Inventory not found' });
        }
    } catch (error) {
        res.status(404).send({ message: 'Inventory not found' });
    }
});

// POST /api/v1/inventories/add_stock - Tăng stock
// Body: { product: ObjectID, quantity: Number }
router.post('/add_stock', async function (req, res, next) {
    try {
        const { product, quantity } = req.body;

        if (!product || !quantity || quantity <= 0) {
            return res.status(400).send({ message: 'product và quantity (> 0) là bắt buộc' });
        }

        let inventory = await inventorySchema.findOneAndUpdate(
            { product: product },
            { $inc: { stock: quantity } },
            { new: true }
        ).populate({ path: 'product', select: 'title slug price' });

        if (!inventory) {
            return res.status(404).send({ message: 'Inventory không tìm thấy cho product này' });
        }

        res.status(200).send(inventory);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

// POST /api/v1/inventories/remove_stock - Giảm stock
// Body: { product: ObjectID, quantity: Number }
router.post('/remove_stock', async function (req, res, next) {
    try {
        const { product, quantity } = req.body;

        if (!product || !quantity || quantity <= 0) {
            return res.status(400).send({ message: 'product và quantity (> 0) là bắt buộc' });
        }

        // Kiểm tra stock hiện tại có đủ không
        let inventory = await inventorySchema.findOne({ product: product });
        if (!inventory) {
            return res.status(404).send({ message: 'Inventory không tìm thấy cho product này' });
        }
        if (inventory.stock < quantity) {
            return res.status(400).send({ message: `Stock không đủ. Hiện có: ${inventory.stock}` });
        }

        let updated = await inventorySchema.findOneAndUpdate(
            { product: product },
            { $inc: { stock: -quantity } },
            { new: true }
        ).populate({ path: 'product', select: 'title slug price' });

        res.status(200).send(updated);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

// POST /api/v1/inventories/reservation - Đặt trước (giảm stock, tăng reserved)
// Body: { product: ObjectID, quantity: Number }
router.post('/reservation', async function (req, res, next) {
    try {
        const { product, quantity } = req.body;

        if (!product || !quantity || quantity <= 0) {
            return res.status(400).send({ message: 'product và quantity (> 0) là bắt buộc' });
        }

        // Kiểm tra stock hiện tại có đủ không
        let inventory = await inventorySchema.findOne({ product: product });
        if (!inventory) {
            return res.status(404).send({ message: 'Inventory không tìm thấy cho product này' });
        }
        if (inventory.stock < quantity) {
            return res.status(400).send({ message: `Stock không đủ để đặt. Hiện có: ${inventory.stock}` });
        }

        let updated = await inventorySchema.findOneAndUpdate(
            { product: product },
            { $inc: { stock: -quantity, reserved: quantity } },
            { new: true }
        ).populate({ path: 'product', select: 'title slug price' });

        res.status(200).send(updated);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

// POST /api/v1/inventories/sold - Bán hàng (giảm reserved, tăng soldCount)
// Body: { product: ObjectID, quantity: Number }
router.post('/sold', async function (req, res, next) {
    try {
        const { product, quantity } = req.body;

        if (!product || !quantity || quantity <= 0) {
            return res.status(400).send({ message: 'product và quantity (> 0) là bắt buộc' });
        }

        // Kiểm tra reserved hiện tại có đủ không
        let inventory = await inventorySchema.findOne({ product: product });
        if (!inventory) {
            return res.status(404).send({ message: 'Inventory không tìm thấy cho product này' });
        }
        if (inventory.reserved < quantity) {
            return res.status(400).send({ message: `Số lượng đặt trước không đủ. Hiện có: ${inventory.reserved}` });
        }

        let updated = await inventorySchema.findOneAndUpdate(
            { product: product },
            { $inc: { reserved: -quantity, soldCount: quantity } },
            { new: true }
        ).populate({ path: 'product', select: 'title slug price' });

        res.status(200).send(updated);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

module.exports = router;
