const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');

// Get user profile
router.get('/profile', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .select('-password')
            .populate('followers', 'username profilePicture')
            .populate('following', 'username profilePicture');
        
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Follow user
router.post('/follow/:userId', auth, async (req, res) => {
    try {
        const userToFollow = await User.findById(req.params.userId);
        
        if (!userToFollow) {
            return res.status(404).json({ error: 'User not found' });
        }

        if (req.user._id.equals(userToFollow._id)) {
            return res.status(400).json({ error: 'Cannot follow yourself' });
        }

        // Add to following list
        if (!req.user.following.includes(userToFollow._id)) {
            req.user.following.push(userToFollow._id);
            await req.user.save();
        }

        // Add to followers list of the other user
        if (!userToFollow.followers.includes(req.user._id)) {
            userToFollow.followers.push(req.user._id);
            await userToFollow.save();
        }

        res.json({ message: 'Followed successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Unfollow user
router.post('/unfollow/:userId', auth, async (req, res) => {
    try {
        const userToUnfollow = await User.findById(req.params.userId);
        
        if (!userToUnfollow) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Remove from following list
        req.user.following = req.user.following.filter(
            id => !id.equals(userToUnfollow._id)
        );
        await req.user.save();

        // Remove from followers list of the other user
        userToUnfollow.followers = userToUnfollow.followers.filter(
            id => !id.equals(req.user._id)
        );
        await userToUnfollow.save();

        res.json({ message: 'Unfollowed successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;