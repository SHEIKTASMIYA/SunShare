
package com.sample.sunshare.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.sample.sunshare.dao.InstallationDAO;
import com.sample.sunshare.model.Installation;

@Service
public class InstallationService {

    @Autowired
    private InstallationDAO installationDAO;

    public List<Installation> getAllInstallations() {
        return installationDAO.getAllInstallations();
    }

    public Installation getInstallationById(long id) {
        validateId(id);
        return installationDAO.getInstallationById(id);
    }

    public List<Installation> getInstallationsByUser(long userId) {
        validateId(userId);
        return installationDAO.getInstallationsByUser(userId);
    }

    public List<Installation> getInstallationsByCommunity(long communityId) {
        validateId(communityId);
        return installationDAO.getInstallationsByCommunity(communityId);
    }

    public int addInstallation(Installation installation) {

        if (installation == null) {
            throw new IllegalArgumentException(
                    "Installation details are required");
        }

        validateInstallation(installation);

        return installationDAO.addInstallation(installation);
    }

    public int updateInstallation(Installation installation) {

        if (installation == null) {
            throw new IllegalArgumentException(
                    "Installation details are required");
        }

        validateId(installation.getInstallationId());
        validateInstallation(installation);

        return installationDAO.updateInstallation(installation);
    }

    public int deleteInstallation(long id) {
        validateId(id);
        return installationDAO.deleteInstallation(id);
    }

    private void validateInstallation(Installation installation) {

        if (installation.getCapacityKw() <= 0) {
            throw new IllegalArgumentException(
                    "Capacity must be greater than zero");
        }

        if (installation.getInstallationName() == null
                || installation.getInstallationName().isBlank()) {
            throw new IllegalArgumentException(
                    "Installation name is required");
        }

        if (installation.getUserId() <= 0
                || installation.getCommunityId() <= 0) {
            throw new IllegalArgumentException(
                    "Valid user ID and community ID are required");
        }
    }

    private void validateId(long id) {
        if (id <= 0) {
            throw new IllegalArgumentException("Invalid ID");
        }
    }
}
