const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Post = require('../models/Post');
const User = require('../models/User');

// Create post
router.post('/', auth, async (req, res) => {
    try {
        const { imageUrl, caption } = req.body;
        
        const post = new Post({
            user: req.user._id,
            imageUrl,
            caption
        });

        await post.save();
        
        // Populate user details
        await post.populate('user', 'username profilePicture');
        
        res.status(201).json(post);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Like post
router.post('/:postId/like', auth, async (req, res) => {
    try {
        const post = await Post.findById(req.params.postId);
        
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        // Check if already liked
        if (!post.likes.includes(req.user._id)) {
            post.likes.push(req.user._id);
            await post.save();
        }

        res.json({ message: 'Post liked', likes: post.likes.length });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Unlike post
router.post('/:postId/unlike', auth, async (req, res) => {
    try {
        const post = await Post.findById(req.params.postId);
        
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        // Remove like
        post.likes = post.likes.filter(id => !id.equals(req.user._id));
        await post.save();

        res.json({ message: 'Post unliked', likes: post.likes.length });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Add comment
router.post('/:postId/comment', auth, async (req, res) => {
    try {
        const { text } = req.body;
        const post = await Post.findById(req.params.postId);
        
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        const comment = {
            user: req.user._id,
            text
        };

        post.comments.push(comment);
        await post.save();

        // Populate comment user details
        await post.populate('comments.user', 'username profilePicture');
        
        const newComment = post.comments[post.comments.length - 1];
        res.status(201).json(newComment);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get feed (posts from followed users)
router.get('/feed', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        
        const posts = await Post.find({
            user: { $in: [...user.following, user._id] }
        })
        .sort({ createdAt: -1 })
        .populate('user', 'username profilePicture')
        .populate('comments.user', 'username profilePicture')
        .populate('likes', 'username');

        res.json(posts);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get user posts
router.get('/user/:userId', auth, async (req, res) => {
    try {
        const posts = await Post.find({ user: req.params.userId })
            .sort({ createdAt: -1 })
            .populate('user', 'username profilePicture')
            .populate('comments.user', 'username profilePicture');

        res.json(posts);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;