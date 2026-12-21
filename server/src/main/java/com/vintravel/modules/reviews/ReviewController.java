package com.vintravel.modules.reviews;

import com.vintravel.modules.reviews.dto.ReviewDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService service;

    @GetMapping("/services/{publicId}/reviews")
    public List<ReviewDTO> publicList(@PathVariable String publicId) {
        return service.byService(publicId);
    }

    @GetMapping("/reviews/me")
    public List<ReviewDTO> myReviews() {
        return service.myReviews();
    }

    @GetMapping("/reviews/by-order/{orderPublicId}")
    public ResponseEntity<ReviewDTO> reviewByOrder(@PathVariable String orderPublicId) {
        return service.findByOrderPublicId(orderPublicId)
            .map(ResponseEntity::ok)
            .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping("/reviews")
    public ReviewDTO userCreate(@RequestBody ReviewService.CreateReviewRequest body) {
        return service.create(body);
    }

    @PutMapping("/reviews/{publicId}")
    public ReviewDTO userUpdate(@PathVariable String publicId,
                                @RequestBody ReviewService.UpdateReviewRequest body) {
        return service.userUpdate(publicId, body);
    }

    @DeleteMapping("/reviews/{publicId}")
    public Map<String, Boolean> userDelete(@PathVariable String publicId) {
        service.userDelete(publicId);
        return Map.of("success", true);
    }

    @GetMapping("/admin/reviews")
    public List<ReviewDTO> adminList() {
        return service.adminList();
    }

    @PutMapping("/admin/reviews/{publicId}/status")
    public ReviewDTO adminSetStatus(@PathVariable String publicId,
                                    @RequestBody Map<String, String> body) {
        ReviewEntity.Status st = ReviewEntity.Status.valueOf(
            body.getOrDefault("status", "approved"));
        return service.adminSetStatus(publicId, st);
    }

    @DeleteMapping("/admin/reviews/{publicId}")
    public Map<String, Boolean> adminDelete(@PathVariable String publicId) {
        service.adminDelete(publicId);
        return Map.of("success", true);
    }

    @GetMapping("/partner/reviews")
    public List<ReviewDTO> partnerList() {
        return service.partnerList();
    }

    @PostMapping("/partner/reviews/{publicId}/reply")
    public ReviewDTO partnerReply(@PathVariable String publicId,
                                  @RequestBody Map<String, String> body) {
        return service.partnerReply(publicId, body.get("reply"));
    }

    @DeleteMapping("/partner/reviews/{publicId}/reply")
    public ReviewDTO partnerDeleteReply(@PathVariable String publicId) {
        return service.partnerDeleteReply(publicId);
    }
}
