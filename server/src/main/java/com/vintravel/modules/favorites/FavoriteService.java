package com.vintravel.modules.favorites;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.catalog.ServiceEntity;
import com.vintravel.modules.catalog.ServiceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FavoriteService {

    private final FavoriteRepository repo;
    private final ServiceRepository serviceRepo;

    public List<ServiceEntity> mine() {
        Long uid = CurrentUser.id();
        List<Long> ids = repo.findAllByUserId(uid).stream().map(FavoriteEntity::getServiceId).toList();
        return serviceRepo.findAllById(ids);
    }

    @Transactional
    public void add(String servicePublicId) {
        Long uid = CurrentUser.id();
        ServiceEntity s = serviceRepo.findByPublicId(servicePublicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        if (repo.findByUserIdAndServiceId(uid, s.getId()).isEmpty()) {
            FavoriteEntity f = new FavoriteEntity();
            f.setUserId(uid);
            f.setServiceId(s.getId());
            repo.save(f);
        }
    }

    @Transactional
    public void remove(String servicePublicId) {
        Long uid = CurrentUser.id();
        ServiceEntity s = serviceRepo.findByPublicId(servicePublicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        repo.deleteByUserIdAndServiceId(uid, s.getId());
    }
}
